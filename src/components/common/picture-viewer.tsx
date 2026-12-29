import { useEffect, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, XIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button.tsx";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel.tsx";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog.tsx";
import { cn } from "@/lib/utils.ts";

const BUTTON = "size-11 rounded-full bg-black/50 text-white hover:bg-white/20 hover:text-white dark:hover:bg-white/20";

interface PictureViewerProps {
    pictures: string[];
    /** The picture to open with. Null keeps the viewer closed. */
    start: number | null;
    caption?: string;
    onClose: () => void;
}

/** Pictures as large as the screen allows, one at a time. */
function PictureViewer({ pictures, start, caption, onClose }: PictureViewerProps) {
    const [api, setApi] = useState<CarouselApi>();
    const [current, setCurrent] = useState(0);

    useEffect(() => {
        if (!api) return;
        const update = () => setCurrent(api.selectedScrollSnap());
        update();
        api.on("select", update);
        return () => {
            api.off("select", update);
        };
    }, [api]);

    const hasMore = pictures.length > 1;

    return (
        <Dialog open={start !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                data-slot="picture-viewer"
                showCloseButton={false}
                aria-describedby={undefined}
                className="block h-dvh w-screen max-w-none rounded-none border-0 bg-black/90 p-0 text-white shadow-none sm:max-w-none"
            >
                <DialogTitle className="sr-only">{caption || "Picture"}</DialogTitle>
                <Carousel setApi={setApi} opts={{ startIndex: start ?? 0, loop: hasMore }} className="flex h-full flex-col">
                    <div className="flex h-15 shrink-0 items-center justify-between px-2 md:px-4">
                        <p aria-live="polite" className="px-2 text-sm text-white/70 tabular-nums">
                            {hasMore && `${current + 1} of ${pictures.length}`}
                        </p>
                        <DialogClose asChild>
                            <Button variant="ghost" size="icon" aria-label="Close" className={BUTTON}>
                                <XIcon className="size-5" />
                            </Button>
                        </DialogClose>
                    </div>
                    <div className="min-h-0 flex-1 [&>[data-slot=carousel-content]]:h-full">
                        <CarouselContent className="ml-0 h-full">
                            {pictures.map((url, index) => (
                                <CarouselItem
                                    key={`${url}-${index}`}
                                    className="flex items-center justify-center px-2 md:px-20"
                                    // Next to the picture closes it, as people expect.
                                    onClick={(event) => event.target === event.currentTarget && onClose()}
                                >
                                    <img src={url} alt={caption ?? ""} className="max-h-full max-w-full rounded-sm object-contain" />
                                </CarouselItem>
                            ))}
                        </CarouselContent>
                    </div>
                    <p className="mx-auto flex min-h-15 max-w-2xl shrink-0 items-center px-4 py-3 text-center text-sm text-white/80">{caption}</p>
                    {hasMore && (
                        <>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Previous picture"
                                className={cn(BUTTON, "absolute top-1/2 left-4 -translate-y-1/2 max-md:hidden")}
                                onClick={() => api?.scrollPrev()}
                            >
                                <CaretLeftIcon className="size-5" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Next picture"
                                className={cn(BUTTON, "absolute top-1/2 right-4 -translate-y-1/2 max-md:hidden")}
                                onClick={() => api?.scrollNext()}
                            >
                                <CaretRightIcon className="size-5" />
                            </Button>
                        </>
                    )}
                </Carousel>
            </DialogContent>
        </Dialog>
    );
}

export { PictureViewer };
