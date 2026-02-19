'use client'

import Image from "next/image";
import posthog from "posthog-js";

const ExploreBtn = () => {
    const handleClick = () => {
        posthog.capture('explore_events_clicked', {
            button_location: 'hero_section'
        });
    };

    return (
        <a href="#events" className="block mt-7">
            <button type="button" id="explore-btn" className="flex items-center justify-center gap-2 mx-auto" onClick={handleClick}>
                Explore Events
                <Image src="/icons/arrow-down.svg" alt="arrow down" width={24} height={24}/>
            </button>
        </a>
    )
}

export default ExploreBtn