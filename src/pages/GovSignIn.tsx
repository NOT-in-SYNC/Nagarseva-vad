import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

const GovSignIn = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Mock success after short delay
    setTimeout(() => {
      setLoading(false);
      navigate("/gov");
    }, 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md bg-background border border-border/50 p-6 shadow-elegant">
        <div className="flex items-center mb-6">
          <div className="w-10 h-10 rounded-full bg-civic-blue/10 flex items-center justify-center mr-3">
            <Shield className="w-5 h-5 text-civic-blue" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-foreground">Authority Login</h1>
            <p className="text-xs text-muted-foreground">Secure access for officials</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label className="text-xs">Username</Label>
            <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter username" />
          </div>
          <div>
            <Label className="text-xs">Authorized Email ID</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@vadodaracorp.in" />
          </div>
          <div>
            <Label className="text-xs">Mobile number</Label>
            <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="98765 43210" />
          </div>
          <div>
            <Label className="text-xs">Security Code</Label>
            <div className="relative">
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter security code" className="pl-10" />
              <Shield className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
          <Button type="submit" className="w-full bg-gradient-civic" disabled={loading || !username || !email || !mobile || !code}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default GovSignIn;


