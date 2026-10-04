import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — UnwritenPrompt",
  description: "Privacy Policy for UnwritenPrompt.",
};

export default function PrivacyPage() {
  return (
    <main style={{minHeight:"100vh",background:"#0d0d0f",color:"#f5f5f5",padding:"64px 20px",fontFamily:"Arial, sans-serif"}}>
      <article style={{maxWidth:860,margin:"0 auto",background:"#171719",border:"1px solid #2a2a2e",borderRadius:20,padding:"40px"}}>
        <a href="/" style={{color:"#d7ff3f",textDecoration:"none"}}>← Back to UnwritenPrompt</a>
        <h1 style={{fontSize:"2.5rem",margin:"28px 0 8px"}}>Privacy Policy</h1>
        <p style={{color:"#a9a9b0"}}>Last updated: October 4, 2026</p>

        <p>UnwritenPrompt provides tools for creating, organizing, and managing creative prompts and related content. This Privacy Policy explains how information may be collected, used, and protected when you use our website and connected services.</p>

        <h2>Information we collect</h2>
        <p>We may collect information you provide when creating an account or using the service, such as your name, email address, account information, prompts, uploaded media, and other content you choose to provide.</p>

        <h2>Connected social media accounts</h2>
        <p>If you connect a third-party platform such as TikTok, YouTube, or another social network, we may receive information and permissions that you authorize through that platform. We use this access only to provide the features you request, such as connecting an account, managing content, or publishing content on your behalf.</p>

        <h2>How we use information</h2>
        <p>We use information to operate and improve UnwritenPrompt, authenticate users, provide requested features, maintain security, troubleshoot problems, and support integrations with services you choose to connect.</p>

        <h2>Sharing of information</h2>
        <p>We do not sell your personal information. Information may be shared with service providers or third-party platforms only when necessary to operate the service, provide an integration you request, comply with law, or protect the security and rights of users and the service.</p>

        <h2>Data retention and deletion</h2>
        <p>Information is retained only as reasonably necessary to provide the service and meet legal or security requirements. You may disconnect third-party integrations through the applicable service controls. Requests concerning account data or deletion can be submitted through the contact options provided by UnwritenPrompt.</p>

        <h2>Security</h2>
        <p>We use reasonable technical and organizational safeguards intended to protect information. No online service can guarantee absolute security.</p>

        <h2>Third-party services</h2>
        <p>UnwritenPrompt may integrate with third-party services. Their handling of your information is governed by their own privacy policies and terms.</p>

        <h2>Changes to this policy</h2>
        <p>We may update this Privacy Policy as the service changes. The latest version will be published on this page with an updated date.</p>

        <h2>Contact</h2>
        <p>For privacy questions or requests, please use the contact options available on the UnwritenPrompt website.</p>
      </article>
    </main>
  );
}
