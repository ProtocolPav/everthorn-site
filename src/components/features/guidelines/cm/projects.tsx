import GuidelineItem from "../guideline-item";
import {Alert, AlertDescription} from "@/components/ui/alert";
import {BoundingBoxIcon, CheckCircleIcon, MapPinIcon} from "@phosphor-icons/react";
import {Badge} from "@/components/ui/badge";

export default function CMProjects() {
    return (
        <GuidelineItem name="Projects">
            <div className="grid gap-6">
                <div className="grid gap-4">
                    <div className="flex items-start gap-3">
                        <CheckCircleIcon weight={'duotone'} className="size-5 text-green-600 mt-0.5 flex-shrink-0" />
                        <div>
                            <h5>Project Applications</h5>
                            <p className="text-sm mb-2">
                                They are found in the main server under <Badge variant={'command'}>#projects</Badge>,
                                in the Project Applications thread.
                            </p>

                            <ul className="text-sm grid gap-2 list-disc pl-4">
                                <li>
                                    <strong>Wait-List if: </strong>
                                    it's way out of scope, or it's close to someone else's project and they haven't agreed to it yet.
                                    Always ask the people who were there first, also when the styles don't match.
                                </li>
                                <li><strong>Accept if: </strong>
                                    Everything is OK! Most projects should get a yes. Being close to others is fine if they're happy with it.
                                    You can't Un-accept a project, so be sure about it!
                                </li>
                            </ul>

                            <Alert className={'mt-3'}>
                                <BoundingBoxIcon weight={'duotone'} className="size-4" />
                                <AlertDescription>
                                    <div>
                                        Way out of scope means that it's way too big for what it should be, or that we don't believe
                                        they can finish it in a reasonable amount of time. Wait-list it and ask Pav or Ezio to delete it.
                                    </div>
                                </AlertDescription>
                            </Alert>
                        </div>
                    </div>

                    <div className="flex items-start gap-3">
                        <MapPinIcon weight={'duotone'} className="size-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                            <h5>Roads</h5>
                            <p className="text-sm">
                                Roads are a PRIORITY! Make sure all projects are connected to roads, and remind people regularly
                                to do so.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </GuidelineItem>
    )
}