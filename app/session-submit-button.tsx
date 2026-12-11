"use client";

import { useFormStatus } from "react-dom";

export default function SessionSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button className="session-submit" type="submit" disabled={pending} aria-busy={pending}>
      {pending ? (
        <><span className="session-spinner" aria-hidden="true" /> Sending request…</>
      ) : (
        <>Request a session <span aria-hidden="true">↗</span></>
      )}
    </button>
  );
}
