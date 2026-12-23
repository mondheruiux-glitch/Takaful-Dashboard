import { DEFAULT_ROLE, STAFF_ROLES } from "@/lib/takaful/actors";

import { ROLE_COOKIE, ROLE_PENDING_ATTR, ROLE_QUERY_PARAM, ROLE_STORAGE_KEY } from "./role-keys";

/**
 * Runs in <head> before the page paints. The server renders the role in the role cookie (or the default).
 * If the browser's role (?role= or saved) differs from that, it marks <html> so the content stays hidden until RoleProvider switches roles. This avoids
 * showing one role's work to another, even for a frame.
 */
export function RoleBootScript() {
  const code = `
    (function () {
      try {
        var roles = ${JSON.stringify(STAFF_ROLES)};
        var cookie = document.cookie.split("; ").find(function (c) { return c.indexOf(${JSON.stringify(`${ROLE_COOKIE}=`)}) === 0; });
        var cookieRole = cookie ? cookie.split("=")[1] : null;
        var serverRole = roles.indexOf(cookieRole) >= 0 ? cookieRole : ${JSON.stringify(DEFAULT_ROLE)};
        var fromUrl = new URLSearchParams(window.location.search).get(${JSON.stringify(ROLE_QUERY_PARAM)});
        var saved = null;
        try { saved = window.localStorage.getItem(${JSON.stringify(ROLE_STORAGE_KEY)}); } catch (e) {}
        var role = roles.indexOf(fromUrl) >= 0 ? fromUrl : roles.indexOf(saved) >= 0 ? saved : null;
        if (role && role !== serverRole) {
          document.documentElement.setAttribute(${JSON.stringify(ROLE_PENDING_ATTR)}, "true");
        }
      } catch (e) {}
    })();
  `;

  /* biome-ignore lint/security/noDangerouslySetInnerHtml: required to hide mismatched role content before paint */
  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
