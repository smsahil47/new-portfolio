/**
 * Phones and tablets held upright stack the scene above the headline. Landscape screens put it beside the headline.
 * Decided by shape, not just width: a tablet held upright is 820px wide but still a tall, narrow screen.
 */
export const isCompactLayout = (width: number, height: number) => width < 820 || height > width * 1.1;
