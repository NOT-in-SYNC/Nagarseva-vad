import { useState, useRef, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, Upload, X, RotateCcw, CheckCircle, AlertCircle, Smartphone } from "lucide-react";
import { useI18n } from "@/lib/i18n";

interface PhotoCaptureProps {
  issueType: string;
  onPhotoCaptured: (photos: File[], issueType: string) => void;
  onClose: () => void;
  modeRestriction?: 'camera' | 'gallery';
}

const PhotoCapture = ({ issueType, onPhotoCaptured, onClose, modeRestriction }: PhotoCaptureProps) => {
  const { t } = useI18n();
  const [captureMode, setCaptureMode] = useState<'select' | 'camera' | 'preview'>('select');
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [isCameraSupported, setIsCameraSupported] = useState(false);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryOpenedRef = useRef(false);

  // Check if device is mobile
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent.toLowerCase();
      const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsMobile(isMobileDevice || isTouchDevice);
    };
    
    checkMobile();
  }, []);

  // Check if camera is supported
  useEffect(() => {
    const checkCameraSupport = async () => {
      try {
        // Check if getUserMedia is supported
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          setIsCameraSupported(false);
          return;
        }

        // Check if there are video input devices
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasCamera = devices.some(device => device.kind === 'videoinput');
        setIsCameraSupported(hasCamera);
      } catch (err) {
        setIsCameraSupported(false);
      }
    };
    
    checkCameraSupport();
  }, []);

  // Auto-navigate based on restriction
  useEffect(() => {
    if (modeRestriction === 'camera') {
      setCaptureMode('select');
      startCamera();
    } else if (modeRestriction === 'gallery') {
      setCaptureMode('select');
      if (!galleryOpenedRef.current) {
        galleryOpenedRef.current = true;
        setTimeout(() => openFileDialog(), 0);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modeRestriction]);

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    
    if (imageFiles.length === 0) {
      setError('Please select valid image files');
      return;
    }
    
    if (photoFiles.length + imageFiles.length > 5) {
      setError('Maximum 5 images allowed');
      return;
    }
    
    const newPhotos = [...photoFiles, ...imageFiles];
    setPhotoFiles(newPhotos);
    
    // Create previews for new images
    const newPreviews = [...photoPreviews];
    let loadedCount = 0;
    
    imageFiles.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        newPreviews[photoFiles.length + index] = e.target?.result as string;
        loadedCount++;
        
        if (loadedCount === imageFiles.length) {
          setPhotoPreviews(newPreviews);
          setCaptureMode('preview');
          setError('');
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const startCamera = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      // Check if we're in HTTPS or localhost (allow for development)
      if (window.location.protocol !== 'https:' && 
          !['localhost', '127.0.0.1', '0.0.0.0'].includes(window.location.hostname)) {
        setError('Camera access requires HTTPS. Please use a secure connection.');
        setIsLoading(false);
        return;
      }
      
      // Stop any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      
      // Try different constraints in order of preference
      const constraintOptions = [
        {
          video: {
            facingMode: isMobile ? 'environment' : 'user',
            width: { ideal: 1920, max: 1920 },
            height: { ideal: 1080, max: 1080 }
          }
        },
        {
          video: {
            facingMode: isMobile ? 'environment' : 'user',
            width: { ideal: 1280, max: 1280 },
            height: { ideal: 720, max: 720 }
          }
        },
        {
          video: {
            width: { ideal: 640, max: 640 },
            height: { ideal: 480, max: 480 }
          }
        },
        {
          video: true // Fallback to basic video
        }
      ];
      
      let stream = null;
      let constraintError = null;
      
      // Try each constraint until one works
      for (const constraints of constraintOptions) {
        try {
          stream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          constraintError = err;
          console.warn('Failed with constraints:', constraints, err);
        }
      }
      
      if (!stream) {
        throw constraintError || new Error('Failed to start camera');
      }
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video metadata to load
        videoRef.current.onloadedmetadata = () => {
          if (videoRef.current) {
            videoRef.current.play()
              .then(() => {
                console.log('Video playing successfully');
                setCaptureMode('camera');
                setIsLoading(false);
              })
              .catch((playErr) => {
                console.error('Video play error:', playErr);
                setError('Failed to start camera preview. Please try again.');
                setIsLoading(false);
              });
          }
        };
        
        // Handle errors
        videoRef.current.onerror = (err) => {
          console.error('Video element error:', err);
          setError('Camera preview failed. Please try again.');
          setIsLoading(false);
        };
      }
    } catch (err: any) {
      console.error('Camera error:', err);
      let errorMessage = 'Failed to access camera. Please try again.';
      
      if (err instanceof Error) {
        switch (err.name) {
          case 'NotAllowedError':
            errorMessage = 'Camera access denied. Please allow camera permissions in your browser and try again.';
            break;
          case 'NotFoundError':
            errorMessage = 'No camera found on this device. Please use file upload instead.';
            break;
          case 'NotReadableError':
            errorMessage = 'Camera is being used by another application. Please close other apps and try again.';
            break;
          case 'OverconstrainedError':
            errorMessage = 'Camera constraints not supported. Trying basic camera access.';
            break;
          case 'SecurityError':
            errorMessage = 'Camera access blocked by security settings. Please check your browser permissions.';
            break;
        }
      }
      
      setError(errorMessage);
      setIsLoading(false);
    }
  };

  const capturePhoto = () => {
    if (photoFiles.length >= 5) {
      setError('Maximum 5 images allowed');
      return;
    }
    
    if (!videoRef.current || !canvasRef.current) {
      setError('Camera not ready. Please try again.');
      return;
    }
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (!context) {
      setError('Canvas not supported. Please try a different browser.');
      return;
    }
    
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      setError('Camera not ready. Please wait for the camera to load.');
      return;
    }
    
    try {
      // Set canvas dimensions to match video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      // Draw video frame to canvas
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      // Convert canvas to blob with good quality
      canvas.toBlob((blob) => {
        if (blob) {
          const timestamp = Date.now();
          const file = new File([blob], `civic-issue-${issueType.toLowerCase().replace(/\s+/g, '-')}-${timestamp}.jpg`, { 
            type: 'image/jpeg',
            lastModified: timestamp
          });
          const preview = URL.createObjectURL(blob);
          
          console.log('Photo captured:', file.name, file.size, 'bytes');
          
          setPhotoFiles(prev => [...prev, file]);
          setPhotoPreviews(prev => [...prev, preview]);
          setCurrentPhotoIndex(photoFiles.length); // Set to new photo index
          
          // Don't stop camera after first photo - allow multiple captures
          if (photoFiles.length + 1 >= 5) {
            // Stop camera only when reaching max photos
            if (streamRef.current) {
              streamRef.current.getTracks().forEach(track => track.stop());
              streamRef.current = null;
            }
            setCaptureMode('preview');
          } else {
            // Show success message but keep camera active
            setError('');
            // Brief success indication
            const originalError = error;
            setError(`Photo ${photoFiles.length + 1} captured! ${5 - (photoFiles.length + 1)} more allowed.`);
            setTimeout(() => setError(originalError), 2000);
          }
        } else {
          setError('Failed to capture photo. Please try again.');
        }
      }, 'image/jpeg', 0.9);
    } catch (err) {
      console.error('Photo capture error:', err);
      setError('Failed to capture photo. Please try again.');
    }
  };

  const retakePhoto = () => {
    setPhotoFiles([]);
    setPhotoPreviews([]);
    setCaptureMode('select');
    setError('');
    setCurrentPhotoIndex(0);
  };
  
  const removePhoto = (index: number) => {
    setPhotoFiles(prev => prev.filter((_, i) => i !== index));
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index));
    if (currentPhotoIndex >= index && currentPhotoIndex > 0) {
      setCurrentPhotoIndex(currentPhotoIndex - 1);
    }
  };

  const submitReport = () => {
    if (photoFiles.length > 0) {
      onPhotoCaptured(photoFiles, issueType);
    }
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-background border border-border/50 shadow-elegant">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-semibold text-foreground">{t('photo.header_title',)} {issueType}</h2>
              <p className="text-sm text-muted-foreground">{t('photo.header_subtitle')}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Mode Selection */}
          {captureMode === 'select' && (
            <div className="space-y-4">
              {/* Show mode-specific instructions */}
              <div className="p-3 bg-muted/30 rounded-lg border border-border/30">
                <p className="text-sm text-muted-foreground text-center">
                  {modeRestriction === 'camera' 
                    ? '📸 On-site reporting: Use your device camera to capture live photos of the issue'
                    : modeRestriction === 'gallery'
                    ? '🖼️ Remote reporting: Upload photos from your device gallery or storage'
                    : 'Choose how you want to add photos to your report'
                  }
                </p>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                {/* Camera option - only for onsite reporting or when not restricted */}
                {isCameraSupported && modeRestriction === 'camera' && (
                  <Button
                    onClick={startCamera}
                    disabled={isLoading}
                    className="h-16 flex-col bg-gradient-civic hover:opacity-90"
                  >
                    <Camera className="w-6 h-6 mb-2" />
                    <span>{isLoading ? 'Starting Camera...' : 'Take Live Photos'}</span>
                    <span className="text-xs opacity-80">Use device camera</span>
                  </Button>
                )}
                
                {/* Gallery option - prioritized for remote reporting, available for both */}
                {modeRestriction === 'gallery' ? (
                  <Button
                    onClick={openFileDialog}
                    className="h-16 flex-col bg-gradient-civic hover:opacity-90"
                  >
                    <Upload className="w-6 h-6 mb-2" />
                    <span>Upload from Gallery</span>
                    <span className="text-xs opacity-80">Select from device storage</span>
                  </Button>
                ) : modeRestriction === 'camera' ? (
                  <Button
                    onClick={openFileDialog}
                    variant="outline"
                    className="h-12 flex-row"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    <span className="text-sm">Or upload from gallery</span>
                  </Button>
                ) : (
                  <Button
                    onClick={openFileDialog}
                    variant="outline"
                    className="h-16 flex-col"
                  >
                    <Upload className="w-6 h-6 mb-2" />
                    <span>Upload from Gallery</span>
                    <span className="text-xs opacity-80">Select from device storage</span>
                  </Button>
                )}
              </div>
              
              {!isCameraSupported && modeRestriction === 'camera' && (
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <AlertCircle className="w-4 h-4 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Camera not available on this device. Please use gallery upload instead.</p>
                </div>
              )}
              
              {modeRestriction === 'gallery' && (
                <div className="text-center p-3 bg-civic-blue/10 rounded-lg border border-civic-blue/20">
                  <AlertCircle className="w-4 h-4 mx-auto mb-2 text-civic-blue" />
                  <p className="text-xs text-civic-blue">
                    📱 Remote Reporting: Camera access is disabled for remote reporting. Please upload existing photos from your gallery.
                  </p>
                </div>
              )}

              {/* Mobile Tips */}
              {isMobile && (
                <div className="text-center p-3 bg-civic-blue/5 border border-civic-blue/20 rounded-lg">
                  <Smartphone className="w-4 h-4 mx-auto mb-2 text-civic-blue" />
                  <p className="text-xs text-civic-blue">
                    {modeRestriction === 'camera' 
                      ? '💡 Tip: For best live photos, hold your phone steady and ensure good lighting at the issue location'
                      : modeRestriction === 'gallery'
                      ? '💡 Tip: Select clear, well-lit photos that show the issue details clearly'
                      : t('photo.tip')
                    }
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Camera Mode */}
          {captureMode === 'camera' && (
            <div className="space-y-4">
              <div className="relative bg-black rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  className="w-full h-64 object-cover"
                  autoPlay
                  playsInline
                  muted
                />
                <div className="absolute inset-0 border-4 border-white/20 rounded-lg pointer-events-none"></div>
                {/* Camera overlay for better UX */}
                <div className="absolute top-4 left-4 bg-black/50 text-white px-2 py-1 rounded text-xs">
                  📱 Live Camera
                </div>
                {/* Photo counter overlay */}
                {photoFiles.length > 0 && (
                  <div className="absolute top-4 right-4 bg-civic-green/90 text-white px-2 py-1 rounded text-xs">
                    {photoFiles.length} photo{photoFiles.length !== 1 ? 's' : ''} taken
                  </div>
                )}
              </div>
              
              {/* Photo thumbnails if any photos taken */}
              {photoFiles.length > 0 && (
                <div className="flex space-x-2 overflow-x-auto pb-2">
                  {photoPreviews.map((preview, index) => (
                    <div key={index} className="relative flex-shrink-0">
                      <img
                        src={preview}
                        alt={`Photo ${index + 1}`}
                        className="w-12 h-12 object-cover rounded border-2 border-civic-green"
                      />
                      <div className="absolute -top-1 -right-1 bg-civic-green text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                        {index + 1}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="flex justify-center space-x-3">
                <Button
                  onClick={capturePhoto}
                  className="bg-gradient-civic hover:opacity-90"
                  size="lg"
                  disabled={photoFiles.length >= 5}
                >
                  <Camera className="w-5 h-5 mr-2" />
                  {photoFiles.length === 0 
                    ? 'Take Photo' 
                    : photoFiles.length >= 5 
                    ? 'Max Photos Reached'
                    : `Take Photo (${photoFiles.length + 1}/5)`
                  }
                </Button>
                
                {/* Show done button if photos taken */}
                {photoFiles.length > 0 && (
                  <Button
                    onClick={() => {
                      // Stop camera and go to preview
                      if (streamRef.current) {
                        streamRef.current.getTracks().forEach(track => track.stop());
                        streamRef.current = null;
                      }
                      setCaptureMode('preview');
                    }}
                    variant="outline"
                    size="lg"
                    className="border-civic-green text-civic-green hover:bg-civic-green/10"
                  >
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Done ({photoFiles.length})
                  </Button>
                )}
                
                <Button
                  onClick={retakePhoto}
                  variant="outline"
                  size="lg"
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  {photoFiles.length > 0 ? 'Clear All' : 'Cancel'}
                </Button>
              </div>
            </div>
          )}

          {/* Preview Mode */}
          {captureMode === 'preview' && (
            <div className="space-y-4">
              {/* Main Photo Display */}
              <div className="relative">
                <img
                  src={photoPreviews[currentPhotoIndex]}
                  alt={`Photo ${currentPhotoIndex + 1}`}
                  className="w-full h-64 object-cover rounded-lg border border-border/50"
                />
                <Badge className="absolute top-2 left-2 bg-civic-green text-white">
                  {issueType}
                </Badge>
                <div className="absolute top-2 right-2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                  {currentPhotoIndex + 1} of {photoFiles.length}
                </div>
              </div>
              
              {/* Photo Thumbnails */}
              {photoFiles.length > 1 && (
                <div className="flex space-x-2 overflow-x-auto pb-2">
                  {photoPreviews.map((preview, index) => (
                    <div key={index} className="relative flex-shrink-0">
                      <img
                        src={preview}
                        alt={`Thumbnail ${index + 1}`}
                        className={`w-16 h-16 object-cover rounded-lg cursor-pointer border-2 ${
                          currentPhotoIndex === index ? 'border-civic-blue' : 'border-border/50'
                        }`}
                        onClick={() => setCurrentPhotoIndex(index)}
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute -top-1 -right-1 w-6 h-6 p-0 rounded-full"
                        onClick={() => removePhoto(index)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Add More Photos Button */}
              {photoFiles.length < 5 && (
                <div className="flex justify-center gap-2">
                  {isCameraSupported && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        startCamera();
                      }}
                      className="text-sm border-civic-blue text-civic-blue hover:bg-civic-blue/10"
                    >
                      <Camera className="w-4 h-4 mr-2" />
                      Take More Photos
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={openFileDialog}
                    className="text-sm"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Upload More ({photoFiles.length}/5)
                  </Button>
                </div>
              )}
              
              <div className="flex justify-center space-x-3">
                <Button
                  onClick={submitReport}
                  className="bg-gradient-civic hover:opacity-90"
                  size="lg"
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Continue with {photoFiles.length} photo{photoFiles.length !== 1 ? 's' : ''}
                </Button>
                <Button
                  onClick={retakePhoto}
                  variant="outline"
                  size="lg"
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Clear All
                </Button>
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-destructive" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            </div>
          )}

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            capture={isMobile ? "environment" : undefined}
            onChange={handleFileSelect}
            className="hidden"
          />
          
          {/* Hidden canvas for camera capture */}
          <canvas ref={canvasRef} className="hidden" />
        </div>
      </Card>
    </div>
  );
};

export default PhotoCapture;
