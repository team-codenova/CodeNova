export interface SampleRequest {
    id: string;
    label: string;
    message: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
    {
        id: "bakery",
        label: "Crumb & Co Bakery",
        message:
            "Hey! We need a modern website for our bakery, Crumb & Co, ASAP. It should have a homepage, our menu, and a contact page, plus maybe online ordering if it's simple. Keep the design super clean and mobile-friendly. I can send over our logo and a few cake photos next week. Needs to be live before Valentine's Day, and try to keep the cost reasonable.",
    },
    {
        id: "coaching",
        label: "Coaching Class App",
        message:
            "Hi, I need a simple app for my coaching class. Students should see the timetable and notes. Maybe fee payment also. Need it before June.",
    },
    {
        id: "clothing",
        label: "Contradictory Clothing Shop",
        message:
            "I have a clothing shop and want a clean website to show my new collection. I already have a logo. Need it urgently by Friday, actually no rush take your time so it looks modern. Budget should be reasonable.",
    },
];