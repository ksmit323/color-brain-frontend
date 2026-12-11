import type { RedyeLocale } from "../../i18n/redye/locales.ts";

export const REDYE_VIDEO_POSTER_SRC = "/images/redye/luis-intro-poster.jpg";

export function getRedyeVideoSrc(
  locale: RedyeLocale,
  mediaOrigin = "",
): string {
  const origin = mediaOrigin.trim().replace(/\/+$/, "");
  switch (locale) {
    case "en":
      return `${origin}/media/luis-intro-en-v1.mp4`;
    case "vi":
      return `${origin}/media/luis-intro-vi-v1.mp4`;
    default: {
      const _exhaustive: never = locale;
      return _exhaustive;
    }
  }
}

function mountIntroVideo(
  slot: HTMLElement,
  videoSrc: string,
  posterSrc: string,
): HTMLVideoElement {
  const video = document.createElement("video");
  video.className = "rhero__video-el";
  video.controls = true;
  video.playsInline = true;
  video.preload = "auto";
  video.poster = posterSrc;

  const source = document.createElement("source");
  source.src = videoSrc;
  source.type = "video/mp4";
  video.append(source);

  slot.classList.add("is-playing");
  slot.append(video);
  return video;
}

export function bindRedyeIntroVideo(root: HTMLElement): void {
  const slot = root.querySelector<HTMLElement>("[data-redye-video-slot]");
  const trigger = root.querySelector<HTMLButtonElement>("[data-redye-video-play]");
  if (!slot || !trigger) return;

  const videoSrc = slot.dataset.videoSrc?.trim() ?? "";
  const posterSrc = slot.dataset.videoPoster?.trim() || REDYE_VIDEO_POSTER_SRC;
  if (!videoSrc) return;

  trigger.addEventListener("click", () => {
    if (slot.querySelector("video")) return;
    trigger.hidden = true;
    const posterImg = slot.querySelector<HTMLImageElement>(".rhero__video-poster");
    if (posterImg) posterImg.hidden = true;

    const video = mountIntroVideo(slot, videoSrc, posterSrc);
    void video.play().catch(() => {});
    video.focus({ preventScroll: true });
  });
}

export function pauseRedyeIntroVideo(root: HTMLElement): void {
  const video = root.querySelector<HTMLVideoElement>("[data-redye-video-slot] video");
  if (video && !video.paused) video.pause();
}
