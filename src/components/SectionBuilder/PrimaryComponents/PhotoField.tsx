// src/components/SectionBuilder/PrimaryComponents/PhotoField.tsx
'use client';

import Image from 'next/image';
import { useRef, useState, useEffect } from 'react';
import Button from '@/components/CoreComponents/Button';
import { cx } from '@/components/CoreComponents/classNames';
import { useTurnstile } from '@/contexts/TurnstileContext';
import type { PhotoSize } from '@/components/ResumeData/resumeTypes';
import styles from './PrimaryComponents.module.css';
import PhotoCropModal from './PhotoCropModal';

type Props = {
  src: string | null;
  size: PhotoSize;
  onChange: (src: string | null) => void;
  onSizeChange: (size: PhotoSize) => void;
  isGuest?: boolean;
  className?: string;
};

const photoSizeOptions: Array<{ value: PhotoSize; label: string }> = [
  { value: 'mini', label: 'Mini' },
  { value: 'medium', label: 'Medium' },
  { value: 'max', label: 'Max' },
];

function getPhotoSizeClassName(size: PhotoSize) {
  switch (size) {
    case 'medium': return styles.photoMedium;
    case 'max': return styles.photoMax;
    case 'mini':
    default: return styles.photoMini;
  }
}

export default function PhotoField({
  src,
  size,
  onChange,
  onSizeChange,
  className,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { requestChallenge } = useTurnstile();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Cleanup object URL on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Basic validation before opening modal
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Invalid file type. Only JPEG, PNG, and WebP are allowed.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    
    // Allow slightly larger files before crop (server limits to 2MB after compression)
    if (file.size > 10 * 1024 * 1024) { 
      setError('File too large. Please select a smaller image.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setError(null);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function uploadFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      let response = await fetch('/api/upload/photo', {
        method: 'POST',
        body: formData,
      });

      if (response.status === 403) {
        const data = await response.json();
        if (data.challengeRequired) {
          const turnstileToken = await requestChallenge(
            data.purpose || 'Please verify to upload a photo.'
          );
          const headers: Record<string, string> = {};
          if (turnstileToken) headers['X-Turnstile-Token'] = turnstileToken;
          response = await fetch('/api/upload/photo', {
            method: 'POST',
            headers,
            body: formData,
          });
        } else {
          throw new Error(data.error || 'Upload failed');
        }
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      onChange(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      handleModalClose();
    }
  }

  function handleModalClose() {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRemovePhoto() {
    onChange(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  const sizeClassName = getPhotoSizeClassName(size);

  return (
    <>
      <div className={cx(styles.primaryRoot, styles.photoField, className)}>
        {src ? (
          <Image
            src={src}
            alt="Profile"
            width={150}
            height={150}
            unoptimized
            className={cx(styles.photoPreview, sizeClassName)}
          />
        ) : (
          <div className={cx(styles.photoPlaceholder, sizeClassName)}>
            Photo
          </div>
        )}

        {error && (
          <div style={{
            color: 'var(--danger)',
            fontSize: '12px',
            marginTop: '4px',
            textAlign: 'center',
            maxWidth: '200px',
          }}>
            {error}
          </div>
        )}

        <div className={styles.photoActions}>
          <Button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? 'Uploading...' : src ? 'Change' : '+ Photo'}
          </Button>
          {src && (
            <Button
              type="button"
              variant="danger"
              onClick={handleRemovePhoto}
              disabled={uploading}
            >
              Remove
            </Button>
          )}
          <select
            className={styles.photoSizeSelect}
            value={size}
            onChange={(event) => onSizeChange(event.target.value as PhotoSize)}
          >
            {photoSizeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handleFileChange}
          />
        </div>
      </div>

      {selectedFile && previewUrl && (
        <PhotoCropModal
          file={selectedFile}
          previewUrl={previewUrl}
          onCancel={handleModalClose}
          onUpload={uploadFile}
        />
      )}
    </>
  );
}