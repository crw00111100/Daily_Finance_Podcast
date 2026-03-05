import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail, Twitter, Linkedin, Share2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .email({ message: "Please enter a valid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
});

const Footer = () => {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();

    const result = emailSchema.safeParse({ email });
    if (!result.success) {
      toast.error(result.error.errors[0].message);
      return;
    }

    setIsLoading(true);
    try {
      const validEmail = result.data.email;

      // Check if email already exists
      const { data: existing } = await supabase
        .from("subscribers")
        .select("is_active")
        .eq("email", validEmail)
        .maybeSingle();

      if (existing) {
        if (existing.is_active) {
          toast.info("You're already subscribed! 🎉");
          return;
        }
        // Re-activate
        const { error } = await supabase
          .from("subscribers")
          .update({ is_active: true })
          .eq("email", validEmail);
        if (error) throw error;
      } else {
        // New subscriber
        const { error } = await supabase
          .from("subscribers")
          .insert({ email: validEmail });
        if (error) throw error;
      }

      // Send confirmation email
      supabase.functions.invoke("confirm-subscription", {
        body: { email: validEmail },
      });

      toast.success(
        existing ? "Welcome back! You've been re-subscribed. 🎉" : "Thanks for subscribing! Check your inbox for a confirmation email."
      );
      setEmail("");
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const generateArchiveLinks = () => {
    const links = [];
    const today = new Date();

    // Show only 6 past days (as files older than 7 days are auto-deleted)
    for (let i = 1; i <= 6; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      // Format date in local time zone
      const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const displayDate = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

      links.push({
        date: displayDate,
        url: `/?date=${dateString}`
      });
    }

    return links;
  };

  const shareOnSocial = (platform: string) => {
    const url = window.location.href;
    const text = "Check out Daily Finance Podcast - Daily financial news explained simply!";

    switch (platform) {
      case "twitter":
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
        break;
      case "linkedin":
        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "_blank");
        break;
      default:
        navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
    }
  };

  return (
    <footer className="glass-strong mt-24">
      <div className="container mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Archive Links */}
          <div>
            <h3 className="text-lg font-bold text-card-foreground mb-4 flex items-center gap-2">
              📅 Past Podcasts
            </h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="/"
                  className="text-primary hover:text-primary/80 transition-colors text-sm font-semibold"
                >
                  📍 Today
                </a>
              </li>
              {generateArchiveLinks().map((link, index) => (
                <li key={index}>
                  <a
                    href={link.url}
                    className="text-muted-foreground hover:text-primary transition-colors text-sm"
                  >
                    {link.date}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Email Subscription */}
          <div>
            <h3 className="text-lg font-bold text-card-foreground mb-4 flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Subscribe
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Get daily financial news delivered to your inbox
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <Input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1"
              />
              <Button type="submit" variant="default" disabled={isLoading}>
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Subscribe"}
              </Button>
            </form>
          </div>

          {/* Social Sharing */}
          <div>
            <h3 className="text-lg font-bold text-card-foreground mb-4 flex items-center gap-2">
              <Share2 className="w-5 h-5" />
              Share
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              Share Daily Finance Podcast with your network
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() => shareOnSocial("twitter")}
                className="hover:bg-primary hover:text-primary-foreground"
              >
                <Twitter className="w-5 h-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => shareOnSocial("linkedin")}
                className="hover:bg-primary hover:text-primary-foreground"
              >
                <Linkedin className="w-5 h-5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => shareOnSocial("copy")}
                className="hover:bg-primary hover:text-primary-foreground"
              >
                <Share2 className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 pt-8 border-t border-border text-center">
          <p className="text-sm text-muted-foreground">
            © 2025 Daily Finance Podcast. Making financial news accessible to everyone.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
