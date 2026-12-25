import { Chapter, CopyChip, Picture, Step, Steps, Text, TextLink, Topic } from "../parts";

const BENEFITS = [
    { title: "A pin on the map", text: "Everyone can find your build on the world map." },
    { title: "A Discord thread", text: "Share your progress and hear what people think." },
    { title: "A wiki page", text: "Write down its lore, its updates and how it came to be." },
];

export function Projects() {
    return (
        <Chapter id="projects" intro="Projects are how we organise and show off what people build. Every build needs to be registered as one.">
            <Steps>
                <Step title="Find a spot">
                    Look around in game or on the <TextLink to="/map">world map</TextLink>, and note the coordinates. Leave some room to the projects around you.
                </Step>
                <Step title="Apply for your project">
                    On Discord, run <CopyChip value="/project apply" label="Command" /> and fill in the name, a description and the coordinates.
                </Step>
                <Step title="Start building once it's approved">A Community Manager looks at every application.</Step>
                <Step title="Connect it to a road">You're not done until people can walk there.</Step>
            </Steps>

            <Topic id="start-small" title="Start small">
                <Text>
                    You can only apply for a large project once you've <strong>completed at least one other project</strong>. Before that, it will be denied.
                </Text>
            </Topic>

            <Topic id="roads" title="Every project needs a road">
                <Text>
                    All projects must connect to our road system. A simple dirt path is fine, and so is an elaborate, decorated route. Building it is up to you, but you can
                    always ask for help.
                </Text>
                <Picture
                    src="/guidelines/redbeard-industries.webp"
                    alt="Dirt paths between wooden houses and colourful market tents, next to a lake"
                    caption={
                        <>
                            Paths through{" "}
                            <TextLink to="/wiki/$slug" params={{ slug: "redbeard_industries" }}>
                                Redbeard Industries
                            </TextLink>
                        </>
                    }
                    className="mt-6"
                    imageClassName="aspect-video sm:aspect-21/9 object-[50%_75%]"
                />
            </Topic>

            <Topic id="project-benefits" title="What you get">
                <div className="mt-4 grid items-center gap-8 sm:grid-cols-2">
                    <dl className="grid gap-5">
                        {BENEFITS.map(({ title, text }) => (
                            <div key={title}>
                                <dt className="text-[17px] font-bold">{title}</dt>
                                <dd className="text-base leading-relaxed text-foreground/75">{text}</dd>
                            </div>
                        ))}
                    </dl>
                    <Picture src="/guidelines/map-hands.webp" alt="Someone holding a map of Everthorn with projects marked on it" imageClassName="aspect-1200/680 rounded-none" />
                </div>
            </Topic>
        </Chapter>
    );
}
