import { resumeSchema, type Resume } from './index.js';

export interface ResumeNormalizationBlock {
  readonly id: string; readonly text: string;
  readonly kind: 'heading' | 'paragraph' | 'list-item' | 'table-cell' | 'header' | 'footer' | 'unknown';
  readonly readingOrder: number; readonly pageNumber: number;
  readonly source?: { readonly hyperlinks?: readonly { readonly text: string; readonly target?: string }[] };
}
export interface ResumeNormalizationInput { readonly fileName: string; readonly blocks: readonly ResumeNormalizationBlock[]; }
export type NormalizedFieldConfidence = 'high' | 'medium' | 'low' | 'not-found';
export interface ResumeNormalizationResult {
  readonly resume: Resume;
  readonly confidence: Record<'name'|'email'|'phone'|'summary'|'skills'|'experience'|'education'|'certifications'|'projects', NormalizedFieldConfidence>;
  readonly unassignedBlocks: readonly { readonly blockId: string; readonly text: string; readonly reason: 'section_not_supported'|'ambiguous_content' }[];
  readonly warnings: readonly string[];
}
interface Section { heading: string; blocks: ResumeNormalizationBlock[]; }
const HEADINGS: Record<string,string> = {
  summary:'summary','professional summary':'summary',profile:'summary',objective:'summary',
  skills:'skills','technical skills':'skills','core skills':'skills','key skills':'skills','technical competencies':'skills',
  experience:'experience','work experience':'experience',employment:'experience','professional experience':'experience',
  education:'education',academic:'education',certifications:'certifications',certificates:'certifications',
  projects:'projects','personal projects':'projects',
};
const KEYS = new Set(Object.keys(HEADINGS));
const DATE = /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:present|current|(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+)?(?:19|20)\d{2})/i;
const URL = /https?:\/\/[^\s)]+/i;
const clean = (s:string) => s.replace(/\s+/g,' ').trim();
const key = (s:string) => clean(s).replace(/[:：]+$/,'').toLowerCase();
function section(blocks: readonly ResumeNormalizationBlock[], target:string): Section|undefined {
  let active=false, heading=''; const found:ResumeNormalizationBlock[]=[];
  for (const b of blocks) {
    const k=key(b.text), detected=b.kind==='heading'||KEYS.has(k);
    if (detected && HEADINGS[k]) { if(active) break; if(HEADINGS[k]===target){active=true;heading=b.text;} continue; }
    if(active) found.push(b);
  }
  return active?{heading,blocks:found}:undefined;
}
function parts(s:string):string[]{return s.split(/\s*[|•]\s*|\s+ at \s+/i).map(clean).filter(Boolean);}
function evidence(bs:readonly ResumeNormalizationBlock[]) {
  return {sourceText:bs.map(b=>clean(b.text)).filter(Boolean).join('\n'),sourceBlockIds:bs.map(b=>b.id),
    date:bs.map(b=>b.text.match(DATE)?.[0]).find(Boolean)??'',url:bs.map(b=>b.text.match(URL)?.[0]).find(Boolean)??''};
}
function experience(s?:Section):Record<string,unknown>[] {
  const bs=s?.blocks.filter(b=>clean(b.text))??[]; if(!bs.length)return[];
  const p=parts(bs[0].text),e=evidence(bs),d=e.date?e.date.split(/\s*(?:-|–|—|to)\s*/i):[];
  const description=bs.slice(p.length>1?1:0).filter(b=>!DATE.test(b.text)&&!URL.test(b.text))
    .map(b=>clean(b.text).replace(/^[-•*]\s*/, '')).filter(Boolean).join('\n');
  return [{title:p[0]??'',company:p[1]??'',location:p[2]??'',startDate:d[0]?.trim()??'',endDate:d[1]?.trim()??'',description,...e}];
}
function education(s?:Section):Record<string,unknown>[] {
  const bs=s?.blocks.filter(b=>clean(b.text))??[];if(!bs.length)return[];
  const p=parts(bs[0].text),e=evidence(bs),rest=bs.slice(1).map(b=>clean(b.text)).filter(Boolean);
  return [{institution:p[0]??'',degree:p[1]??rest[0]??'',fieldOfStudy:p[2]??'',
    graduationDate:e.date||rest.find(x=>/\b(?:19|20)\d{2}\b/.test(x))||'',location:p[3]??'',...e}];
}
function certifications(s?:Section):Record<string,unknown>[] {
  return (s?.blocks??[]).filter(b=>clean(b.text)).map(b=>{const p=parts(b.text),e=evidence([b]);
    return {name:p[0]??clean(b.text),issuer:p[1]??'',date:e.date,url:e.url,...e};});
}
function projects(s?:Section):Record<string,unknown>[] {
  const bs=s?.blocks.filter(b=>clean(b.text))??[];if(!bs.length)return[];
  const p=parts(bs[0].text),e=evidence(bs);
  const technologies=bs.flatMap(b=>b.text.match(/(?:technologies|tech stack|tools)\s*:\s*(.+)$/i)?.[1]?.split(/[,;|]/).map(clean)??[]);
  const description=bs.slice(1).map(b=>clean(b.text).replace(/^[-•*]\s*/, '')).filter(Boolean).join('\n');
  return [{name:p[0]??'',description,technologies,url:e.url,...e}];
}
/** Maps conservative field candidates and retains original source evidence for correction. */
export function normalizeResume(input:ResumeNormalizationInput):ResumeNormalizationResult {
  const bs=[...input.blocks].filter(b=>clean(b.text)).sort((a,b)=>a.readingOrder-b.readingOrder), all=bs.map(b=>b.text).join('\n');
  const email=all.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]??'';
  const phone=all.match(/(?:\+?\d[\d\s().-]{7,}\d)/)?.[0]?.trim()??'';
  const nameBlock=bs.find(b=>b.kind==='heading'&&!KEYS.has(key(b.text)))??bs.find(b=>b.kind!=='footer'&&!/@|https?:\/\//i.test(b.text));
  const name=nameBlock?clean(nameBlock.text):'';
  const sections={summary:section(bs,'summary'),skills:section(bs,'skills'),experience:section(bs,'experience'),
    education:section(bs,'education'),certifications:section(bs,'certifications'),projects:section(bs,'projects')};
  const summary=sections.summary?.blocks.map(b=>clean(b.text)).filter(Boolean).join(' ')??'';
  const skills=sections.skills?sections.skills.blocks.flatMap(b=>b.text.split(/[,;|•·]+/).map(clean))
    .filter((v,i,a)=>!!v&&v.length<=60&&!/[.!?]$/.test(v)&&a.findIndex(x=>x.toLowerCase()===v.toLowerCase())===i):[];
  const links=new Set<string>();
  for(const b of bs){for(const h of b.source?.hyperlinks??[])if(h.target&&/^https?:\/\//i.test(h.target))links.add(h.target);
    for(const u of b.text.match(/https?:\/\/[^\s)]+/gi)??[])links.add(u.replace(/[),.;]+$/,''));}
  const consumed=new Set<string>([...(nameBlock?[nameBlock.id]:[]),
    ...bs.filter(b=>(email&&b.text.includes(email))||(phone&&b.text.includes(phone))).map(b=>b.id),
    ...Object.values(sections).flatMap(s=>s?[...s.blocks.map(b=>b.id),bs.find(b=>b.text===s.heading)?.id??'']:[])]);
  const unassignedBlocks=bs.filter(b=>!consumed.has(b.id)).map(b=>({blockId:b.id,text:clean(b.text),
    reason:b.kind==='unknown'?'ambiguous_content' as const:'section_not_supported' as const}));
  const exp=experience(sections.experience),edu=education(sections.education),cert=certifications(sections.certifications),proj=projects(sections.projects);
  const resume=resumeSchema.parse({schemaVersion:'1.0',basics:{name,email,phone,links:[...links]},summary,skills,
    experience:exp,education:edu,certifications:cert,projects:proj});
  const warnings:string[]=[];
  if(!name)warnings.push('No confident name candidate was found.');
  if(!email)warnings.push('No email address was found.');
  if(!phone)warnings.push('No phone number was found.');
  if(unassignedBlocks.length)warnings.push('Some extracted content needs manual classification.');
  if(exp.length||edu.length||cert.length||proj.length)warnings.push('Section fields are best-effort candidates. Review their attached source evidence before using them.');
  return {resume,confidence:{name:!name?'not-found':nameBlock?.kind==='heading'?'high':'medium',
    email:email?'high':'not-found',phone:phone?'medium':'not-found',summary:summary?'medium':'not-found',
    skills:skills.length?'medium':'not-found',experience:exp.length?'low':'not-found',education:edu.length?'low':'not-found',
    certifications:cert.length?'low':'not-found',projects:proj.length?'low':'not-found'},unassignedBlocks,warnings};
}
