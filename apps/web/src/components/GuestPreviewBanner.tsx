interface GuestPreviewBannerProps {
  onExit: () => void;
}

export function GuestPreviewBanner({ onExit }: GuestPreviewBannerProps) {
  return (
    <section
      aria-label="Guest preview information"
      className="mt-5 flex flex-col gap-3 rounded-2xl border border-[#d9e4ca] bg-[#f0f4e7] p-4 text-sm text-[#315b3d] sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 text-base">
          ⓘ
        </span>
        <p className="leading-6">
          <strong>Guest preview is active.</strong> Parsing and editing run in
          this app. Saved drafts stay in this browser; cloud sync, account-based
          version history and private file storage require sign-in.
        </p>
      </div>
      <button
        type="button"
        onClick={onExit}
        className="shrink-0 self-start rounded-lg border border-[#b9cba8] px-3 py-2 text-xs font-semibold text-[#244a32] transition hover:bg-white/70"
      >
        Return to sign in
      </button>
    </section>
  );
}
