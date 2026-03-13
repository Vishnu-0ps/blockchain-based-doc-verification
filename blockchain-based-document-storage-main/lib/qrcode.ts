import QRCode from 'qrcode';

/**
 * Generate QR code as data URL
 */
export async function generateQRCode(data: string): Promise<string> {
  try {
    const qrDataUrl = await QRCode.toDataURL(data, {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    return qrDataUrl;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
}

/**
 * Generate QR code verification URL
 */
export function getVerificationUrl(certificateHash: string): string {
  const baseUrl = typeof window !== 'undefined' 
    ? window.location.origin 
    : process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3001';
  return `${baseUrl}/verify?hash=${certificateHash}`;
}

/**
 * Download QR code as PNG image
 */
export async function downloadQRCode(certificateHash: string, fileName: string = 'certificate-qr') {
  try {
    const verificationUrl = getVerificationUrl(certificateHash);
    const qrDataUrl = await generateQRCode(verificationUrl);
    
    // Create download link
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `${fileName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error('Error downloading QR code:', error);
    throw new Error('Failed to download QR code');
  }
}

/**
 * Generate QR code as canvas element
 */
export async function generateQRCanvas(
  data: string,
  canvas: HTMLCanvasElement
): Promise<void> {
  try {
    await QRCode.toCanvas(canvas, data, {
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
  } catch (error) {
    console.error('Error generating QR canvas:', error);
    throw new Error('Failed to generate QR canvas');
  }
}

/**
 * Generate QR code SVG string
 */
export async function generateQRSVG(data: string): Promise<string> {
  try {
    const svg = await QRCode.toString(data, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    return svg;
  } catch (error) {
    console.error('Error generating QR SVG:', error);
    throw new Error('Failed to generate QR SVG');
  }
}
