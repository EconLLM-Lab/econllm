import { useEffect } from "react";

const BASE_TITLE = "EconLLM Lab";

export const usePageTitle = (pageTitle?: string) => {
  useEffect(() => {
    document.title = pageTitle
      ? `${pageTitle} — ${BASE_TITLE}`
      : `${BASE_TITLE} — AI × Economics Research`;
  }, [pageTitle]);
};
