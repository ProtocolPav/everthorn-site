import {Icon} from "@phosphor-icons/react";

export interface Toggle {
    id: string;
    icon?: Icon;
    /** Image URL, shown instead of `icon`. */
    image?: string;
    name: string;
    visible: boolean;
    description?: string;
}
