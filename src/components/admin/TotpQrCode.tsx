import QRCode from "qrcode";

/**
 * The QR code an authenticator app scans to add a staff account. Drawn on the
 * server as an SVG, so the setup key never leaves this page for another
 * service. Shown only while setup is unfinished, like the key itself.
 */
export async function TotpQrCode({ uri }: { uri: string }) {
  const svg = await QRCode.toString(uri, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    color: { dark: "#1c1c1a", light: "#ffffff" },
  });
  return (
    <div
      role="img"
      aria-label="QR code to scan with your authenticator app"
      className="size-48 border border-ink/15 bg-white p-1 [&>svg]:size-full"
      // The SVG is generated here from the setup address; it contains no outside text.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
