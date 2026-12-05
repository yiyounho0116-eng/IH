import { BarChart3, ClipboardList, GraduationCap, Home, MessageSquareText, Mic, Settings } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Home", ko: "홈", icon: Home },
  { href: "/learning", label: "Learning", ko: "사전 학습", icon: GraduationCap },
  { href: "/practice", label: "Practice", ko: "유형별 연습", icon: Mic },
  { href: "/mock-test", label: "Mock Test", ko: "실전 모의고사", icon: ClipboardList },
  { href: "/feedback", label: "Feedback", ko: "피드백", icon: MessageSquareText },
  { href: "/progress", label: "Progress", ko: "학습 분석", icon: BarChart3 },
  { href: "/settings", label: "Settings", ko: "설정", icon: Settings },
] as const;
