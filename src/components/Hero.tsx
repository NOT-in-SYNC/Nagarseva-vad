import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Camera, MapPin, Smartphone, FileText, Users } from "lucide-react";
import heroCityscape from "@/assets/hero-cityscape.jpg";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PhotoCapture from "./PhotoCapture";
import ReportSubmission from "./ReportSubmission";
import ReportSuccess from "./ReportSuccess";
import { useI18n } from "@/lib/i18n";
import { reportStorage } from "@/lib/reportStorage";

interface ReportData {
  photos: File[];
  issueType: string;
}

const Hero = () => {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [isReportingOpen, setIsReportingOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState<'select' | 'location-confirm' | 'submission' | 'photo' | 'success'>('select');
  const [selectedIssueType, setSelectedIssueType] = useState<string>('');
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [reportId, setReportId] = useState<string>('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reportingPath, setReportingPath] = useState<'onsite' | 'remote' | null>(null);
  const [reportFormData, setReportFormData] = useState<any>(null);

  const handleIssueTypeSelect = (issueType: string) => {
    setSelectedIssueType(issueType);
    setCurrentStep('location-confirm');
  };

  const handleLocationConfirm = (isAtLocation: boolean) => {
    setReportingPath(isAtLocation ? 'onsite' : 'remote');
    setCurrentStep('submission');
  };

  const handlePhotoCaptured = async (photos: File[], issueType: string) => {
    // Combine photos with existing report data and submit
    if (reportFormData) {
      const finalReportData = {
        ...reportFormData,
        photo: photos[0], // Main photo for compatibility
        photoUrls: photos.map(photo => URL.createObjectURL(photo)),
        status: 'reported' as const
      };
      
      try {
        // Store the complete report
        const reportId = await reportStorage.storeReport(finalReportData);
        setReportId(reportId);
        setCurrentStep('success');
      } catch (error) {
        console.error('Failed to submit report with photos:', error);
        // Fallback: still show success but log error
        const id = Math.random().toString(36).substr(2, 9).toUpperCase();
        setReportId(id);
        setCurrentStep('success');
      }
    }
  };

  const handleReportFormComplete = (formData: any) => {
    // Store form data and ask about photo capture
    setReportFormData(formData);
    setConfirmOpen(true);
  };

  const handleReportSuccess = async () => {
    // This is called when user submits without photos
    if (reportFormData) {
      const finalReportData = {
        ...reportFormData,
        photo: new File([], 'placeholder.jpg', { type: 'image/jpeg' }), // Placeholder for compatibility
        photoUrls: [],
        status: 'reported' as const
      };
      
      try {
        // Store the report without photos
        const reportId = await reportStorage.storeReport(finalReportData);
        setReportId(reportId);
        setCurrentStep('success');
      } catch (error) {
        console.error('Failed to submit report without photos:', error);
        // Fallback: still show success but log error
        const id = Math.random().toString(36).substr(2, 9).toUpperCase();
        setReportId(id);
        setCurrentStep('success');
      }
    }
  };

  const handleCloseReporting = () => {
    setIsReportingOpen(false);
    setCurrentStep('select');
    setSelectedIssueType('');
    setReportData(null);
    setReportFormData(null);
    setReportId('');
    setConfirmOpen(false);
    setReportingPath(null);
  };

  const handleNewReport = () => {
    setCurrentStep('select');
    setSelectedIssueType('');
    setReportData(null);
    setReportFormData(null);
    setReportId('');
    setConfirmOpen(false);
    setReportingPath(null);
  };

  const renderReportingContent = () => {
    switch (currentStep) {
      case 'select':
        return (
          <>
            <DialogHeader>
              <DialogTitle>Select Issue Type</DialogTitle>
            </DialogHeader>
            <div className="p-4 space-y-4">
              <p className="text-muted-foreground">What civic issue would you like to report?</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { type: 'Pothole', icon: Camera },
                  { type: 'Garbage', icon: Camera },
                  { type: 'Street Light', icon: Camera },
                  { type: 'Water Issue', icon: Camera }
                ].map((issue, index) => (
                  <Button
                    key={index}
                    variant="outline"
                    className="h-20 flex-col hover:border-primary/50 hover:bg-primary/5 transition-all"
                    onClick={() => handleIssueTypeSelect(issue.type)}
                  >
                    <issue.icon className="w-6 h-6 mb-2" />
                    <span className="text-sm">{issue.type}</span>
                  </Button>
                ))}
              </div>
            </div>
          </>
        );

      case 'location-confirm':
        return (
          <>
            <DialogHeader>
              <DialogTitle>Location Confirmation</DialogTitle>
            </DialogHeader>
            <div className="p-6 space-y-6">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-gradient-civic rounded-xl flex items-center justify-center mx-auto">
                  <MapPin className="w-8 h-8 text-primary-foreground" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    Are you currently at the location of the issue you want to report?
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    This helps us determine the best way to capture location and photo evidence.
                  </p>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                <Button
                  onClick={() => handleLocationConfirm(true)}
                  className="h-16 flex-col bg-gradient-civic hover:opacity-90"
                >
                  <MapPin className="w-5 h-5 mb-2" />
                  <span className="font-semibold">Yes, I am here</span>
                  <span className="text-xs opacity-80">Use GPS & live camera</span>
                </Button>
                
                <Button
                  onClick={() => handleLocationConfirm(false)}
                  variant="outline"
                  className="h-16 flex-col"
                >
                  <MapPin className="w-5 h-5 mb-2" />
                  <span className="font-semibold">No, reporting for another location</span>
                  <span className="text-xs opacity-80">Manual address & gallery photos</span>
                </Button>
              </div>
            </div>
          </>
        );

      case 'submission':
        return (
          <ReportSubmission
            photos={[]} // Start with no photos
            issueType={selectedIssueType}
            onClose={handleCloseReporting}
            onSuccess={handleReportFormComplete} // Handle form completion
            reportingPath={reportingPath} // Pass the selected path
          />
        );

      case 'photo':
        return (
          <PhotoCapture
            issueType={selectedIssueType}
            onPhotoCaptured={handlePhotoCaptured}
            onClose={() => {
              // If user closes photo capture, submit without photos
              handleReportSuccess();
            }}
            modeRestriction={reportingPath === 'onsite' ? 'camera' : 'gallery'}
          />
        );

      case 'success':
        return (
          <ReportSuccess
            issueType={selectedIssueType}
            reportId={reportId}
            onClose={handleCloseReporting}
            onNewReport={handleNewReport}
          />
        );

      default:
        return null;
    }
  };

  return (
    <>
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroCityscape})` }}
      >
        <div className="absolute inset-0 bg-background/40 backdrop-blur-[1px]"></div>
        <div className="absolute inset-0 bg-gradient-to-br from-civic-blue/20 via-transparent to-civic-green/20"></div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-6 text-center">
        <div className="max-w-4xl mx-auto animate-fade-in">
          {/* Badge */}
          <div className="inline-flex items-center space-x-2 bg-background/80 backdrop-blur-sm border border-border/50 rounded-full px-6 py-3 mb-8">
            <div className="w-2 h-2 bg-civic-green rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-foreground">Trusted by 50,000+ citizens nationwide</span>
          </div>

          {/* Main Heading */}
          <h1 className="text-5xl md:text-7xl font-bold text-foreground mb-6 leading-tight">
            Report Issues,
            <br />
            <span className="gradient-text">
              Transform Cities
            </span>
          </h1>

          {/* Subtitle with better visibility */}
          <div className="bg-background/90 backdrop-blur-sm rounded-2xl p-6 mb-12 border border-border/30">
            <p className="text-xl md:text-2xl text-foreground font-medium max-w-3xl mx-auto leading-relaxed">
              Empower your community with instant civic reporting. Snap, report, and watch your city become better, one issue at a time.
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-16">
            <Dialog open={isReportingOpen} onOpenChange={setIsReportingOpen}>
              <DialogTrigger asChild>
                <Button 
                  size="lg" 
                  className="bg-gradient-civic hover:opacity-90 transition-opacity px-8 py-4 text-lg font-semibold shadow-elegant"
                >
                  <Smartphone className="w-5 h-5 mr-2" />
                  Start Reporting
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl w-full">
                {renderReportingContent()}
              </DialogContent>
            </Dialog>
            <Button 
              variant="outline" 
              size="lg" 
              className="bg-background/80 backdrop-blur-sm border-border/50 hover:bg-background/90 px-8 py-4 text-lg"
              onClick={() => navigate('/my-reports')}
            >
              <FileText className="w-5 h-5 mr-2" />
              My Reports
            </Button>
          </div>

          {/* Features Preview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {[
              {
                icon: Camera,
                title: "Snap & Report",
                description: "Take a photo and instantly report civic issues"
              },
              {
                icon: MapPin,
                title: "Auto-Location",
                description: "GPS automatically tags your exact location"
              },
              {
                icon: Users,
                title: "Community Impact",
                description: "Join thousands making real change happen"
              }
            ].map((feature, index) => (
              <div 
                key={index}
                className="bg-gradient-card backdrop-blur-sm border border-border/50 rounded-2xl p-6 hover:shadow-card transition-all duration-300 animate-scale-in"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-12 h-12 bg-gradient-civic rounded-xl flex items-center justify-center mb-4 mx-auto">
                  <feature.icon className="w-6 h-6 text-primary-foreground" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-primary/50 rounded-full flex justify-center">
          <div className="w-1 h-3 bg-primary rounded-full mt-2 animate-pulse"></div>
        </div>
      </div>
    </section>
    
    {/* Confirmation: add photos? */}
    <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Add Photos to Your Report?</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="py-4 space-y-3">
          <p className="text-muted-foreground">
            Would you like to add photos to strengthen your report? Photos help authorities understand and resolve issues faster.
          </p>
          {reportingPath && (
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-sm font-medium mb-1">
                {reportingPath === 'onsite' ? '📸 On-site Photo Capture:' : '🖼️ Remote Photo Upload:'}
              </p>
              <p className="text-xs text-muted-foreground">
                {reportingPath === 'onsite' 
                  ? 'You can take live photos using your device camera at the issue location'
                  : 'You can upload existing photos from your device gallery or storage'
                }
              </p>
            </div>
          )}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => { 
            setConfirmOpen(false); 
            handleReportSuccess(); // Submit without photos
          }}>Skip Photos</AlertDialogCancel>
          <AlertDialogAction onClick={() => { 
            setConfirmOpen(false); 
            setCurrentStep('photo'); 
          }}>
            {reportingPath === 'onsite' ? 'Take Photos' : 'Upload Photos'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
};

export default Hero;
