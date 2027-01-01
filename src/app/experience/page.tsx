/**
 * /experience — CAMERA-BIAS variant of the landing page.
 *
 * Same content panels as /, but the persistent BIC scene fills the WHOLE
 * viewport and the car slides across it via postMessage camera bias,
 * instead of the iframe resizing to half-width.
 *
 * Keep both routes so the end user can visually compare which approach
 * feels better.
 */

import HomePage from "../page";

export default function ExperiencePage() {
  return <HomePage />;
}
