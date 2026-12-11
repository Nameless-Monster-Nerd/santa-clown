"use client";

import { useRef } from "react";
import { hush } from "./voice";

/** "Watch demo" button that plays the walkthrough video in a pop-up. */
export function DemoVideo() {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  function open() {
    hush(); // Santa shouldn't talk over the video.
    dialog.current?.showModal();
    void video.current?.play().catch(() => {});
  }

  return (
    <>
      <button type="button" className="demo-open" onClick={open}>
        ▶ Watch demo
      </button>
      <dialog
        ref={dialog}
        className="demo"
        aria-label="How Santa Clown works"
        onClose={() => video.current?.pause()}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      >
        <div className="demo-head">
          <span>How Santa Clown works</span>
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close video">
            ✕
          </button>
        </div>
        <video ref={video} src="/demo.mp4" poster="/demo-poster.jpg" controls playsInline preload="none" />
      </dialog>
    </>
  );
}
