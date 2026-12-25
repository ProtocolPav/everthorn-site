import { createFileRoute, Outlet } from '@tanstack/react-router'
import SiteHeader from "@/components/layout/header/header.tsx";
import {PAGE_ID} from "@/components/layout/header/mobile.tsx";
import {SiteFooter} from "@/components/layout/footer/footer.tsx";

export const Route = createFileRoute('/_main')({
  component: RouteComponent,
})

function RouteComponent() {
  return (
      <>
          <SiteHeader/>

          {/* Isolated, so nothing in a page can end up over the open header */}
          <div id={PAGE_ID} className="isolate">
              <Outlet/>

              <SiteFooter/>
          </div>
      </>
  )
}
