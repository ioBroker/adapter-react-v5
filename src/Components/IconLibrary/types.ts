export interface IconLibraryCategory {
    id: string;
    name: ioBroker.Translated;
    /** The icons of this category are the classic room and device icons, not icons of the library */
    builtin?: boolean;
}

export interface IconLibraryItem {
    /** ID of the category */
    c: string;
    /** Unique ID of the icon */
    id: string;
    /** Name in every language */
    n: ioBroker.Translated;
    /** SVG path of the icon with the view box 0 0 24 24 */
    p: string;
}

/** Drawing of a line icon: SVG elements with their attributes on the view box 0 0 24 24 */
export type IconLibraryLineNode = [string, Record<string, string>][];

/** An icon drawn with lines (strokes in `currentColor`) instead of a filled path */
export interface IconLibraryLineItem {
    /** ID of the category */
    c: string;
    /** Unique ID among the line icons */
    id: string;
    /** Name in every language */
    n: ioBroker.Translated;
    /** Elements of the drawing */
    l: IconLibraryLineNode;
}
