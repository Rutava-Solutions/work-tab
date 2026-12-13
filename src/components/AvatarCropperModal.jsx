import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  Button,
  Content,
  Dialog,
  DialogContainer,
  Footer,
  Heading,
  Text
} from '../ui/kit.jsx';
import { Checkmark, Refresh } from '../ui/icons.jsx';
import { cropImageToSquareDataUrl } from '../utils/image.js';

const VIEWPORT_SIZE = 260;

/**
 * Interactive 1:1 square avatar cropper modal with drag pan, slider zoom, and wheel zoom.
 */
export function AvatarCropperModal({ file, onCancel, onConfirm, showToast }) {
  const [objectUrl, setObjectUrl] = useState('');
  const [imgMeta, setImgMeta] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const imgRef = useRef(null);
  const dragRef = useRef(null);
  const stageRef = useRef(null);
  const zoomRef = useRef(1);
  zoomRef.current = zoom;

  useEffect(() => {
    const el = stageRef.current;
    if (!el || !file) return;
    const onWheel = (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      handleZoomChange(Number((zoomRef.current + delta).toFixed(2)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [file, imgMeta]);

  useEffect(() => {
    if (!file) {
      setObjectUrl('');
      setImgMeta(null);
      return;
    }
    if (!file.type?.startsWith('image/')) {
      showToast?.('Please choose a valid image file.', 'negative');
      onCancel?.();
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    setImgMeta(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const clampOffset = (nx, ny, targetZoom, meta = imgMeta) => {
    if (!meta) return { x: 0, y: 0 };
    const coverScale = Math.max(VIEWPORT_SIZE / meta.width, VIEWPORT_SIZE / meta.height);
    const totalScale = coverScale * Math.max(1, targetZoom);
    const drawnW = meta.width * totalScale;
    const drawnH = meta.height * totalScale;
    const maxX = Math.max(0, (drawnW - VIEWPORT_SIZE) / 2);
    const maxY = Math.max(0, (drawnH - VIEWPORT_SIZE) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny))
    };
  };

  const handleZoomChange = (nextZoom) => {
    const clampedZoom = Math.max(1, Math.min(3, Number(nextZoom) || 1));
    setZoom(clampedZoom);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZoom));
  };

  const handlePointerDown = (e) => {
    if (!imgMeta) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setOffset(clampOffset(dragRef.current.originX + dx, dragRef.current.originY + dy, zoom));
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragRef.current = null;
  };

  const handleApply = async () => {
    if (!imgRef.current || !imgMeta) return;
    try {
      const dataUrl = cropImageToSquareDataUrl(
        imgRef.current,
        { zoom, offsetX: offset.x, offsetY: offset.y, viewportSize: VIEWPORT_SIZE },
        256,
        0.88
      );
      await onConfirm?.(dataUrl);
    } catch (err) {
      showToast?.(err?.message || 'Could not crop image.', 'negative');
    }
  };

  const coverScale = imgMeta
    ? Math.max(VIEWPORT_SIZE / imgMeta.width, VIEWPORT_SIZE / imgMeta.height)
    : 1;
  const displayScale = coverScale * zoom;

  return (
    <DialogContainer onDismiss={() => onCancel?.()}>
      {Boolean(file) && (
        <Dialog size="S" isDismissible>
          <Heading>Crop Avatar (1:1)</Heading>
          <Content>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
              <Text>Drag to reposition and zoom to frame your 1:1 square profile photo.</Text>

              {/* 1:1 Crop Stage */}
              <div
                ref={stageRef}
                role="application"
                aria-label="1:1 Avatar Crop Stage"
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                style={{
                  position: 'relative',
                  width: VIEWPORT_SIZE,
                  height: VIEWPORT_SIZE,
                  borderRadius: 14,
                  overflow: 'hidden',
                  backgroundColor: '#141512',
                  border: '1px solid rgba(128, 128, 128, 0.35)',
                  cursor: dragging ? 'grabbing' : 'grab',
                  touchAction: 'none',
                  userSelect: 'none',
                  flexShrink: 0
                }}
              >
                {objectUrl && (
                  <img
                    ref={imgRef}
                    src={objectUrl}
                    alt="Avatar crop preview"
                    draggable={false}
                    onLoad={(e) => {
                      const el = e.currentTarget;
                      if (el.naturalWidth && el.naturalHeight) {
                        setImgMeta({ width: el.naturalWidth, height: el.naturalHeight });
                        setOffset({ x: 0, y: 0 });
                        setZoom(1);
                      }
                    }}
                    onError={() => {
                      showToast?.('Could not decode selected image.', 'negative');
                      onCancel?.();
                    }}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: imgMeta ? imgMeta.width * displayScale : VIEWPORT_SIZE,
                      height: imgMeta ? imgMeta.height * displayScale : VIEWPORT_SIZE,
                      maxWidth: 'none',
                      maxHeight: 'none',
                      transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                      pointerEvents: 'none',
                      userSelect: 'none'
                    }}
                  />
                )}

                {/* 1:1 Circular Frame Mask Overlay */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 10,
                    borderRadius: '9999px',
                    border: '2px solid rgba(255, 255, 255, 0.88)',
                    boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.45)',
                    pointerEvents: 'none'
                  }}
                />
              </div>

              {/* Zoom Controls */}
              <div
                style={{
                  width: VIEWPORT_SIZE,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10
                }}
              >
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label="Zoom out"
                  isDisabled={zoom <= 1}
                  onPress={() => handleZoomChange(Number((zoom - 0.15).toFixed(2)))}
                >
                  −
                </ActionButton>
                <input
                  type="range"
                  aria-label="Zoom level"
                  min={1}
                  max={3}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => handleZoomChange(e.target.value)}
                  style={{ flex: 1, accentColor: 'currentColor', cursor: 'pointer' }}
                />
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label="Zoom in"
                  isDisabled={zoom >= 3}
                  onPress={() => handleZoomChange(Number((zoom + 0.15).toFixed(2)))}
                >
                  +
                </ActionButton>
                <ActionButton
                  isQuiet
                  size="S"
                  aria-label="Reset crop"
                  onPress={() => {
                    setZoom(1);
                    setOffset({ x: 0, y: 0 });
                  }}
                >
                  <Refresh />
                </ActionButton>
              </div>
            </div>
          </Content>
          <Footer>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, width: '100%' }}>
              <Button variant="secondary" onPress={() => onCancel?.()}>
                Cancel
              </Button>
              <Button variant="accent" isDisabled={!imgMeta} onPress={handleApply}>
                <Checkmark />
                <Text>Save 1:1 Crop</Text>
              </Button>
            </div>
          </Footer>
        </Dialog>
      )}
    </DialogContainer>
  );
}
