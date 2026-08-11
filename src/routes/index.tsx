import { createFileRoute, redirect } from "@tanstack/react-router";

/** 상세서 2.3: 로그인 후 기본 경로는 /home 이다. */
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/home" });
  },
});
