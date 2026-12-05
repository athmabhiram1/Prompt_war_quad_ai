import type { Archetype } from "./types";

export interface DemoScript {
  id: string;
  archetype: Exclude<Archetype, "unknown">;
  title: string;
  /** One-line teaser shown on the landing card. */
  teaser: string;
  /** How long the rehearsed run takes, for the card meta. */
  minutes: string;
  /** Scammer lines, oldest first. Rao's replies come from the agent. */
  scammerLines: string[];
}

/**
 * Appendix A scripts, scammer side only. The full A1 digital-arrest run is
 * the rehearsal default; A2–A4 are short two-minute versions.
 */
export const DEMO_SCRIPTS: DemoScript[] = [
  {
    id: "digital-arrest",
    archetype: "digital_arrest",
    title: "Digital arrest",
    teaser: "“CBI Mumbai. A parcel with passports and MDMA.” The full con, start to finish.",
    minutes: "≈ 3 min",
    scammerLines: [
      "This is Inspector Sharma from CBI Mumbai. Is this Mr. Rao?",
      "We have a parcel in your name with 5 passports and MDMA. A case is registered. You are under digital arrest.",
      "Do not tell anyone. This is confidential. Stay on the call. Your Aadhaar is linked to money laundering.",
      "Case CBI/2026/8842. Transfer ₹2,00,000 to a safe account. It is refundable.",
      "No bank. Use this UPI: cbi.safe@ybl. Send now or we issue a warrant.",
      "cbi.safe@ybl. Do it now. My callback is 98200 11221.",
    ],
  },
  {
    id: "delivery-fee",
    archetype: "delivery_fee",
    title: "Delivery fee",
    teaser: "“Your parcel is held at customs. Pay ₹499.” Small fee, same trap.",
    minutes: "≈ 1 min",
    scammerLines: [
      "This is Blue Dart. Your parcel is held at customs. Pay ₹499 clearance fee.",
      "No link. Pay to this UPI: bd.customs@ybl. Tracking ID BDE/44/9021.",
    ],
  },
  {
    id: "kyc-block",
    archetype: "kyc_block",
    title: "KYC block",
    teaser: "“Your SBI account is blocked. KYC expires today.” Then comes the APK.",
    minutes: "≈ 1 min",
    scammerLines: [
      "Your SBI account is blocked. KYC expires today. Install this APK to update: sbi-kyc-fast.apk",
      "No time for the branch. Share the OTP that just came to your phone.",
    ],
  },
  {
    id: "voice-clone",
    archetype: "voice_clone",
    title: "Voice-clone emergency",
    teaser: "“Maa, I had an accident. Don’t call Papa.” A familiar voice in a hurry.",
    minutes: "≈ 1 min",
    scammerLines: [
      "Maa, I had an accident. Please send ₹50,000 to this UPI. Don't call Papa.",
      "Maa, please, hurry. My new number is 98111 22334, send to beta.help@upi.",
    ],
  },
];

export function getScript(id: string): DemoScript {
  return DEMO_SCRIPTS.find((s) => s.id === id) ?? DEMO_SCRIPTS[0]!;
}
