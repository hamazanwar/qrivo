import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
export default function Scanner() {
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const scanner = useRef(null);
  const start = async () => {
    setError("");
    try {
      const instance = new Html5Qrcode("qr-reader");
      scanner.current = instance;
      await instance.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (text) => {
          setResult(text);
          instance.stop().catch(() => {});
          setRunning(false);
        },
        () => {},
      );
      setRunning(true);
    } catch (e) {
      setError(
        "Camera could not start. Check browser permission or upload a QR image.",
      );
    }
  };
  const stop = async () => {
    if (scanner.current?.isScanning) await scanner.current.stop();
    setRunning(false);
  };
  const upload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const instance = new Html5Qrcode("qr-reader");
    try {
      const text = await instance.scanFile(f, true);
      setResult(text);
      setError("");
    } catch {
      setError("Could not read a QR code from this image.");
    }
  };
  useEffect(
    () => () => {
      if (scanner.current?.isScanning) scanner.current.stop().catch(() => {});
    },
    [],
  );
  return (
    <section className="page">
      <div className="page-heading">
        <p className="eyebrow">SCAN A CODE</p>
        <h1>QR Scanner</h1>
        <p className="muted">
          Scan with your camera or upload an existing QR image.
        </p>
      </div>
      <div className="panel scanner-panel">
        <div id="qr-reader" />
        <div className="actions">
          <button className="primary" onClick={running ? stop : start}>
            {running ? "Stop camera" : "Start camera"}
          </button>
          <label className="secondary file-button">
            Upload QR image
            <input type="file" accept="image/*" onChange={upload} hidden />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        {result && (
          <div className="result-box">
            <b>Scanned content</b>
            <p className="break">{result}</p>
            {/^https?:\/\//i.test(result) && (
              <a href={result} target="_blank" rel="noreferrer">
                Open link ↗
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
