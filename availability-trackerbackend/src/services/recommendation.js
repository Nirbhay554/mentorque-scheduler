import { prisma } from "../lib/prisma.js";

export async function getRecommendations(user, callType) {
  const mentors = await prisma.user.findMany({
    where: { role: "MENTOR" },
    select: { id: true, name: true, tags: true, description: true }
  });

  const scoredMentors = mentors.map(mentor => {
    let score = 0;
    const reasons = [];

    const mentorTags = mentor.tags || [];
    const userTags = user.tags || [];

    const commonTags = mentorTags.filter(t => userTags.includes(t));
    score += commonTags.length * 10;
    if (commonTags.length > 0) {
      reasons.push(`Shares tags: ${commonTags.join(", ")}`);
    }

    const mTagsLower = mentorTags.map(t => t.toLowerCase());

    if (callType === "RESUME_REVAMP") {
      if (mTagsLower.some(t => t.includes("big company") || t.includes("tech"))) {
        score += 30;
        reasons.push("Recommended for Resume Revamp (Big Tech background)");
      }
    } else if (callType === "JOB_MARKET_GUIDANCE") {
      if (mTagsLower.some(t => t.includes("good communication"))) {
        score += 30;
        reasons.push("Recommended for Job Market Guidance (Good communication)");
      }
    } else if (callType === "MOCK_INTERVIEW") {
      if (commonTags.length > 0) {
        score += 20;
        reasons.push("Recommended for Mock Interview (Domain match)");
      }
    }

    return { ...mentor, matchScore: score, matchPercentage: Math.min(100, Math.round((score / 50) * 100)), reasons };
  });

  return scoredMentors.sort((a, b) => b.matchScore - a.matchScore);
}
