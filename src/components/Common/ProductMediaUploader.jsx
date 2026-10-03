import React, { useState, useRef } from 'react';
import { 
  Upload, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  X, 
  Check, 
  Loader2, 
  Plus, 
  Play, 
  AlertCircle, 
  Sparkles,
  Link as LinkIcon
} from 'lucide-react';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { processImageFile, handleImageError, DEFAULT_PRODUCT_FALLBACK } from '../../utils/imageUtils';

export default function ProductMediaUploader({
  images = [],
  onImagesChange,
  video = '',
  onVideoChange,
  maxImages = 3,
  presetImages = []
}) {
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [uploadError, setUploadError] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [showVideoUrlInput, setShowVideoUrlInput] = useState(false);
  const [customVideoUrl, setCustomVideoUrl] = useState('');

  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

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
        // Attempt Cloudinary upload first
        const result = await uploadToCloudinary(file, (percent) => {
          setImageProgress(Math.round(((i + percent / 100) / filesToUpload.length) * 100));
        }, 'image');
        uploadedUrls.push(result.url);
      } catch (err) {
        console.warn('Cloudinary upload fallback to local compression:', err);
        // Fallback to local canvas compression if network/preset issues occur
        try {
          const fallbackDataUrl = await processImageFile(file);
          uploadedUrls.push(fallbackDataUrl);
        } catch (compErr) {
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

  // Handle Video File Selection (1 Video up to 50MB)
  const handleVideoFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      setUploadError('Please select a valid video file (MP4, WebM, or MOV).');
      return;
    }

    setIsUploadingVideo(true);
    setUploadError(null);
    setVideoProgress(5);

    try {
      const result = await uploadToCloudinary(file, (percent) => {
        setVideoProgress(percent);
      }, 'video');
      onVideoChange(result.url);
    } catch (err) {
      console.error('Video upload failed:', err);
      setUploadError(err.message || 'Failed to upload video to Cloudinary. Please try again.');
    } finally {
      setIsUploadingVideo(false);
      setVideoProgress(0);
      if (videoInputRef.current) {
        videoInputRef.current.value = '';
      }
    }
  };

  // Remove Video
  const handleRemoveVideo = () => {
    onVideoChange('');
  };

  // Handle Video URL Add
  const handleAddVideoUrl = (e) => {
    e.preventDefault();
    if (!customVideoUrl.trim()) return;
    onVideoChange(customVideoUrl.trim());
    setCustomVideoUrl('');
    setShowVideoUrlInput(false);
    setUploadError(null);
  };

  return (
    <div className="space-y-4">
      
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

      {/* ======================================================== */}
      {/* SECTION 1: PRODUCT PHOTOS (UP TO 3)                       */}
      {/* ======================================================== */}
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
                  <span>Uploading to Cloudinary ({imageProgress}%)...</span>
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
              <span>Cloud Storage Enabled ⚡</span>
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
      </div>

      {/* ======================================================== */}
      {/* SECTION 2: PRODUCT VIDEO (1 OPTIONAL VIDEO)                */}
      {/* ======================================================== */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-purple-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-white flex items-center gap-2">
            <VideoIcon className="w-4 h-4 text-purple-400" />
            <span>Product Showcase Video (Optional)</span>
          </label>
          <span className="text-[10px] text-gray-400">1 Video (Max 50 MB)</span>
        </div>

        {/* Hidden File Input for Video */}
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          onChange={handleVideoFile}
          className="hidden"
        />

        {/* Video Preview Player */}
        {video ? (
          <div className="relative rounded-xl overflow-hidden bg-black/80 border border-purple-500/40 p-2 space-y-2">
            <video
              src={video}
              controls
              className="w-full max-h-56 rounded-lg bg-black object-contain"
            />
            
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> Video Attached &amp; Streamable
              </span>
              <button
                type="button"
                onClick={handleRemoveVideo}
                className="btn bg-rose-600 hover:bg-rose-500 text-white text-[11px] py-1 px-2.5 font-bold rounded-lg transition-colors flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Remove Video</span>
              </button>
            </div>
          </div>
        ) : (
          /* Video Upload Actions */
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              disabled={isUploadingVideo}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-600 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md shadow-purple-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer border border-purple-400/30"
            >
              {isUploadingVideo ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Uploading Video to Cloudinary ({videoProgress}%)...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 text-purple-300 fill-purple-300" />
                  <span>🎬 UPLOAD SHORT VIDEO CLIP (MP4 / MOV)</span>
                </>
              )}
            </button>

            {/* Video Progress Bar if uploading */}
            {isUploadingVideo && (
              <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-purple-500/30">
                <div 
                  className="bg-gradient-to-r from-purple-500 to-cyan-400 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${videoProgress}%` }}
                />
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] pt-1 text-gray-400">
              <button
                type="button"
                onClick={() => setShowVideoUrlInput(!showVideoUrlInput)}
                className="flex items-center gap-1 text-purple-300 hover:text-purple-200 transition-colors"
              >
                <LinkIcon className="w-3 h-3" />
                <span>{showVideoUrlInput ? 'Hide URL input' : 'Paste video URL instead'}</span>
              </button>
              <span className="text-[10px]">Cloud Video CDN 🚀</span>
            </div>

            {/* Video URL Input Form */}
            {showVideoUrlInput && (
              <form onSubmit={handleAddVideoUrl} className="flex gap-2 pt-1 animate-fade-in">
                <input
                  type="url"
                  placeholder="https://example.com/video.mp4"
                  value={customVideoUrl}
                  onChange={(e) => setCustomVideoUrl(e.target.value)}
                  className="input-field text-xs py-1.5 flex-1"
                />
                <button type="submit" className="btn btn-primary text-xs py-1.5 px-3 font-bold">
                  Attach
                </button>
              </form>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
