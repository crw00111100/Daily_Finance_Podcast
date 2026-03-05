import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { Mail, CheckCircle, XCircle, Loader2 } from "lucide-react";

type Status = "confirm" | "loading" | "success" | "error" | "invalid";

const Unsubscribe = () => {
    const [searchParams] = useSearchParams();
    const [status, setStatus] = useState<Status>("confirm");
    const email = searchParams.get("email");

    useEffect(() => {
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            setStatus("invalid");
        }
    }, [email]);

    const handleUnsubscribe = async () => {
        if (!email) return;
        setStatus("loading");
        try {
            const { error } = await supabase
                .from("subscribers")
                .update({ is_active: false })
                .eq("email", email);

            if (error) throw error;
            setStatus("success");
        } catch {
            setStatus("error");
        }
    };

    return (
        <div className="min-h-screen bg-background flex items-center justify-center px-4">
            <div className="max-w-md w-full text-center space-y-6">
                {/* Logo/Brand */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    <Mail className="w-8 h-8 text-primary" />
                    <h1 className="text-2xl font-bold text-card-foreground">Daily Finance Podcast</h1>
                </div>

                {/* Invalid link */}
                {status === "invalid" && (
                    <div className="space-y-4">
                        <XCircle className="w-16 h-16 text-destructive mx-auto" />
                        <h2 className="text-xl font-semibold text-card-foreground">Invalid Link</h2>
                        <p className="text-muted-foreground">
                            This unsubscribe link is invalid or has expired. Please use the link from your email.
                        </p>
                        <Button variant="outline" onClick={() => window.location.href = "/"}>
                            Go to Homepage
                        </Button>
                    </div>
                )}

                {/* Confirmation step */}
                {status === "confirm" && (
                    <div className="space-y-4">
                        <h2 className="text-xl font-semibold text-card-foreground">Unsubscribe</h2>
                        <p className="text-muted-foreground">
                            We're sorry to see you go. You will no longer receive daily finance updates at:
                        </p>
                        <div className="bg-muted rounded-lg px-4 py-3 font-mono text-sm text-card-foreground">
                            {email}
                        </div>
                        <Button
                            variant="destructive"
                            className="w-full"
                            onClick={handleUnsubscribe}
                        >
                            Confirm Unsubscribe
                        </Button>
                        <Button
                            variant="ghost"
                            className="w-full"
                            onClick={() => window.location.href = "/"}
                        >
                            Changed my mind — Go back
                        </Button>
                    </div>
                )}

                {/* Loading */}
                {status === "loading" && (
                    <div className="space-y-4">
                        <Loader2 className="w-16 h-16 animate-spin text-primary mx-auto" />
                        <p className="text-muted-foreground">Processing your request...</p>
                    </div>
                )}

                {/* Success */}
                {status === "success" && (
                    <div className="space-y-4">
                        <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
                        <h2 className="text-xl font-semibold text-card-foreground">You've been unsubscribed</h2>
                        <p className="text-muted-foreground">
                            <strong>{email}</strong> has been removed from our mailing list.
                            You won't receive any more emails from us.
                        </p>
                        <p className="text-sm text-muted-foreground">
                            Changed your mind? You can always re-subscribe from our homepage.
                        </p>
                        <Button variant="outline" onClick={() => window.location.href = "/"}>
                            Go to Homepage
                        </Button>
                    </div>
                )}

                {/* Error */}
                {status === "error" && (
                    <div className="space-y-4">
                        <XCircle className="w-16 h-16 text-destructive mx-auto" />
                        <h2 className="text-xl font-semibold text-card-foreground">Something went wrong</h2>
                        <p className="text-muted-foreground">
                            We couldn't process your request. Please try again or contact us.
                        </p>
                        <Button variant="outline" onClick={() => setStatus("confirm")}>
                            Try Again
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Unsubscribe;
