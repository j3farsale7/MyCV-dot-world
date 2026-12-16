// src/components/SectionBuilder/PrimaryComponents/PhotoCropModal.tsx
'use client';

import { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import type { Area } from 'react-easy-crop';
import styles from './PhotoCropModal.module.css';
import coreStyles from '@/components/CoreComponents/CoreComponents.module.css';

type CompressionLevel = 'none' | 'low' | 'medium' | 'high';

type Props = {
  file: File;
  previewUrl: string;
  onCancel: () => void;
  onUpload: (croppedFile: File) => void;
};

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  compression: CompressionLevel
): Promise<File> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2d context');

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  ctx.fillStyle = 'white';          // ← add
  ctx.fillRect(0, 0, canvas.width, canvas.height); // ← add
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve, reject) => {
    let mimeType = 'image/jpeg';
    let quality = 0.9;

    switch (compression) {
      case 'none':
        mimeType = 'image/png'; // PNG for lossless
        quality = 1.0;
        break;
      case 'low':
        mimeType = 'image/jpeg';
        quality = 0.8;
        break;
      case 'medium':
        mimeType = 'image/jpeg';
        quality = 0.5;
        break;
      case 'high':
        mimeType = 'image/jpeg';
        quality = 0.25;
        break;
    }

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const ext = mimeType === 'image/png' ? 'png' : 'jpg';
          resolve(new File([blob], `cropped-photo.${ext}`, { type: mimeType }));
        } else {
          reject(new Error('Canvas is empty'));
        }
      },
      mimeType,
      quality
    );
  });
}

export default function PhotoCropModal({ file, previewUrl, onCancel, onUpload }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [compression, setCompression] = useState<CompressionLevel>('medium');
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropComplete = useCallback((_: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleUpload = async () => {
    if (!croppedAreaPixels) return;
    setIsProcessing(true);
    try {
      const croppedFile = await getCroppedImg(previewUrl, croppedAreaPixels, compression);
      onUpload(croppedFile);
    } catch (e) {
      console.error('Error cropping image:', e);
      setIsProcessing(false);
    }
  };

  const compressionOptions: { value: CompressionLevel; label: string; desc: string }[] = [
    { value: 'none', label: 'None', desc: 'Best Quality' },
    { value: 'low', label: 'Low', desc: 'Good' },
    { value: 'medium', label: 'Medium', desc: 'Balanced' },
    { value: 'high', label: 'High', desc: 'Smallest' },
  ];

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        <header className={styles.header}>
          <h2 className={styles.title}>Crop & Compress</h2>
          <button className={styles.closeBtn} onClick={onCancel} aria-label="Close">×</button>
        </header>

        <div className={styles.cropContainer}>
          <Cropper
            image={previewUrl}
            crop={crop}
            zoom={zoom}
            aspect={1} // Enforce 1:1 ratio
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className={styles.controls}>
          <div className={styles.controlRow}>
            <span className={styles.controlLabel}>Zoom</span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.1}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className={styles.slider}
            />
          </div>

          <div>
            <span className={styles.controlLabel} style={{ display: 'block', marginBottom: '8px' }}>Compression</span>
            <div className={styles.compressionOptions}>
              {compressionOptions.map((opt) => (
                <label
                  key={opt.value}
                  className={`${styles.compressionOption} ${compression === opt.value ? styles.compressionOptionActive : ''}`}
                >
                  <input
                    type="radio"
                    name="compression"
                    value={opt.value}
                    checked={compression === opt.value}
                    onChange={() => setCompression(opt.value)}
                  />
                  <span>{opt.label}</span>
                  <span className={styles.compressionDesc}>{opt.desc}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <footer className={styles.footer}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onCancel}
            disabled={isProcessing}
          >
            Cancel
          </button>
          <button
            type="button"
            className={`${coreStyles.coreTheme} ${coreStyles.controlButton} ${coreStyles.primaryButton}`}
            onClick={handleUpload}
            disabled={isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Upload'}
          </button>
        </footer>
      </div>
    </div>
  );
}