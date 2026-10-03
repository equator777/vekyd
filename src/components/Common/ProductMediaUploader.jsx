import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  X, 
  Loader2, 
  Plus, 
  AlertCircle, 
  Sparkles,
  Link as LinkIcon,
  MessageCircle
} from 'lucide-react';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { processImageFile, handleImageError, DEFAULT_PRODUCT_FALLBACK } from '../../utils/imageUtils';

export default function ProductMediaUploader({
  images = [],
  onImagesChange,
  maxImages = 3,
  presetImages = []
}) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');

  const imageInputRef = useRef(null);

  // Handle Image File Selection (Single or Multiple up to maxImages)
  const handleImageFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remainingSlots = maxImages - images.length;
    if (remainingSlots <= 0) {
      setUploadError(`You can upload a maximum of ${maxImages} photos.`);
      return;
    }

    const filesToUpload = files.slice(0, remainingSlots);
    setIsUploadingImage(true);
    setUploadError(null);
    setImageProgress(10);

    const uploadedUrls = [];

    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i];
      try {
        const result = await uploadToCloudinary(file, (percent) => {
          setImageProgress(Math.round(((i + percent / 100) / filesToUpload.length) * 100));
        }, 'image');
        uploadedUrls.push(result.url);
      } catch (err) {
        console.warn('Cloudinary upload fallback to local compression:', err);
        try {
          const fallbackDataUrl = await processImageFile(file);
          uploadedUrls.push(fallbackDataUrl);
        } catch {
          setUploadError('Could not process some image files. Please select valid JPEG or PNG files.');
        }
      }
    }

    if (uploadedUrls.length > 0) {
      onImagesChange([...images, ...uploadedUrls]);
    }

    setIsUploadingImage(false);
    setImageProgress(0);
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  // Remove Photo at Index
  const handleRemoveImage = (indexToRemove) => {
    const updated = images.filter((_, idx) => idx !== indexToRemove);
    onImagesChange(updated);
  };

  // Set Photo as Cover (move to index 0)
  const handleSetCover = (index) => {
    if (index === 0) return;
    const item = images[index];
    const remaining = images.filter((_, idx) => idx !== index);
    onImagesChange([item, ...remaining]);
  };

  // Handle URL Add for Image
  const handleAddImageUrl = (e) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    if (images.length >= maxImages) {
      setUploadError(`Maximum of ${maxImages} photos allowed.`);
      return;
    }
    onImagesChange([...images, customUrl.trim()]);
    setCustomUrl('');
    setShowUrlInput(false);
    setUploadError(null);
  };

  return (
    <div className="space-y-3">
      
      {/* Upload Error Banner */}
      {uploadError && (
        <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2 animate-fade-in">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{uploadError}</span>
          <button 
            type="button" 
            onClick={() => setUploadError(null)} 
            className="ml-auto text-rose-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Photo Uploader Box */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-cyan-400" />
            <span>Product Photos * ({images.length}/{maxImages})</span>
          </label>
          <span className="text-[10px] text-gray-400">At least 1 photo required (Max {maxImages})</span>
        </div>

        {/* Hidden File Input for Photos */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleImageFiles}
          className="hidden"
        />

        {/* Photos Grid & Thumbnails */}
        {images.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {images.map((imgUrl, index) => (
              <div 
                key={index} 
                className="relative aspect-square rounded-xl overflow-hidden bg-black/60 border border-white/15 group"
              >
                <img
                  src={imgUrl}
                  alt={`Product view ${index + 1}`}
                  onError={(e) => handleImageError(e, DEFAULT_PRODUCT_FALLBACK)}
                  className="w-full h-full object-cover"
                />

                {/* Primary Cover Badge */}
                {index === 0 ? (
                  <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[9px] font-extrabold shadow-md">
                    Cover Photo
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetCover(index)}
                    className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/70 hover:bg-indigo-600 text-white text-[9px] opacity-0 group-hover:opacity-100 transition-opacity font-semibold"
                    title="Make this the main cover photo"
                  >
                    Set as Cover
                  </button>
                )}

                {/* Remove Photo Button */}
                <button
                  type="button"
                  onClick={() => handleRemoveImage(index)}
                  className="absolute top-1.5 right-1.5 p-1 rounded-md bg-rose-600/90 hover:bg-rose-500 text-white transition-colors shadow-lg"
                  title="Remove this photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {/* Empty slots placeholders */}
            {Array.from({ length: maxImages - images.length }).map((_, emptyIdx) => (
              <button
                key={`empty-${emptyIdx}`}
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={isUploadingImage}
                className="aspect-square rounded-xl border border-dashed border-white/20 hover:border-cyan-400/50 bg-white/[0.02] hover:bg-cyan-500/10 flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:text-cyan-300 transition-all cursor-pointer p-2"
              >
                <Plus className="w-4 h-4" />
                <span className="text-[10px] font-medium text-center">Add Photo {images.length + emptyIdx + 1}</span>
              </button>
            ))}
          </div>
        )}

        {/* Upload Button (if slots remaining) */}
        {images.length < maxImages && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isUploadingImage}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white font-extrabold text-xs shadow-md shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer border border-cyan-300/30"
            >
              {isUploadingImage ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Compressing &amp; Uploading ({imageProgress}%)...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-cyan-200" />
                  <span>📷 {images.length === 0 ? 'UPLOAD UP TO 3 PHOTOS FROM GALLERY' : `ADD MORE PHOTOS (${maxImages - images.length} REMAINING)`}</span>
                </>
              )}
            </button>

            {/* Alternative options: Paste URL & Preset Samples */}
            <div className="flex items-center justify-between text-[11px] pt-1 text-gray-400">
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <LinkIcon className="w-3 h-3" />
                <span>{showUrlInput ? 'Hide URL input' : 'Paste web image URL instead'}</span>
              </button>
              <span className="text-[10px] text-emerald-400 font-semibold">⚡ Auto-Compressed (~200KB)</span>
            </div>

            {/* Custom URL Input Form */}
            {showUrlInput && (
              <form onSubmit={handleAddImageUrl} className="flex gap-2 pt-1 animate-fade-in">
                <input
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="input-field text-xs py-1.5 flex-1"
                />
                <button type="submit" className="btn btn-primary text-xs py-1.5 px-3 font-bold">
                  Add
                </button>
              </form>
            )}

            {/* Preset Samples */}
            {presetImages.length > 0 && images.length === 0 && (
              <div className="pt-2 border-t border-white/10">
                <span className="text-[10px] text-gray-400 block mb-1.5 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-400" /> Quick Sample Photos:
                </span>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {presetImages.map((presetUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onImagesChange([...images, presetUrl])}
                      className="w-12 h-12 rounded-lg overflow-hidden border border-white/20 hover:border-cyan-400 shrink-0 opacity-70 hover:opacity-100 transition-opacity"
                    >
                      <img src={presetUrl} alt="sample" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* WhatsApp Video Walkthrough Note */}
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Need to share a video? Buyers can request live walkthrough videos from you directly over WhatsApp!</span>
        </div>

      </div>

    </div>
  );
}
