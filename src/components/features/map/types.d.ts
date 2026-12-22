import {Icon} from "@phosphor-icons/react";

export interface Toggle {
    id: string;
    icon?: Icon;
    /** Image URL, shown instead of `icon`. */
    image?: string;
    name: string;
    visible: boolean;
    /** Whether names show on the map. Leave out for entries that have none. */
    label_visible?: boolean;
    description?: string;
}
