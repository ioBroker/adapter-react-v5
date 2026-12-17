import { Component } from 'react';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export class Router<P = {}, S = {}> extends Component<P, S> {
    protected onHashChangedBound: () => void;

    constructor(props: P) {
        super(props);
        this.onHashChangedBound = this.onHashChanged.bind(this);
    }

    componentDidMount(): void {
        window.addEventListener('hashchange', this.onHashChangedBound);
    }

    componentWillUnmount(): void {
        window.removeEventListener('hashchange', this.onHashChangedBound);
    }

    // eslint-disable-next-line class-methods-use-this
    onHashChanged(): void {
        // override this function
    }

    /**
     * Put a free-form part of the route into the hash.
     *
     * {@link Router.getLocation} splits the hash at "/" and decodes every part, so everything written
     * here has to be encoded: an object ID may contain a "/" (e.g.
     * `ocpp.0./TACW1142021G1543.1.meterValues.Power_Active_Import`) and a file ID always does.
     * Without this, such an ID is cut off at its first slash when the route is read back, and the
     * rest of it lands in `arg`.
     *
     * Callers pass the raw ID; they must not encode it themselves, or it is encoded twice.
     *
     * @param part the value to write into one segment of the hash
     */
    private static encodeSegment(part: string): string {
        return encodeURIComponent(part);
    }

    /**
     * Gets the location object.
     */
    static getLocation(): { tab: string; dialog: string; id: string; arg: string } {
        let hash = window.location.hash;
        hash = hash.replace(/^#/, '');
        const parts = hash.split('/').map(item => {
            try {
                return item ? decodeURIComponent(item) : '';
            } catch {
                console.error(`Router: Cannot decode ${item}`);
                return item;
            }
        });
        // #tabName/dialogName/deviceId
        return {
            tab: parts[0] || '',
            dialog: parts[1] || '',
            id: parts[2] || '',
            arg: parts[3] || '',
        };
    }

    /**
     * Navigate to a new location. Any parameters that are not set will be taken from the current location.
     */
    static doNavigate(
        tab: string | undefined | null,
        dialog?: string | null,
        id?: string | null,
        arg?: string | null,
    ): void {
        let hash = '';
        const location = Router.getLocation();
        if (arg !== undefined && !id) {
            id = location.id;
        }
        if (id && !dialog) {
            dialog = location.dialog;
        }
        if (dialog && !tab) {
            tab = location.tab;
        } else if (tab === null) {
            tab = location.tab;
        }

        if (tab) {
            hash = `#${tab}`;
            if (dialog) {
                hash += `/${dialog}`;

                if (id) {
                    // `id` and `arg` carry free-form values - an ID with a "/" in it would otherwise
                    // be read back as two segments. `tab` and `dialog` are fixed names of the
                    // application and are left as they are.
                    hash += `/${Router.encodeSegment(id)}`;
                    if (arg !== undefined) {
                        hash += `/${arg === null ? arg : Router.encodeSegment(arg)}`;
                    }
                }
            }
        }
        Router.setHash(hash);
    }

    /**
     * Shows another hash in the address without a navigation.
     *
     * Setting `location.hash` is a navigation, even if the page stays the same. Safari 27 runs a page that comes over
     * plain HTTP from a LAN address (e.g. `http://192.168.1.10:8081`) in a separate "EnhancedSecurity" process, and
     * every navigation of such a page loads the whole page again: in admin, every click on another object did.
     * `history.pushState` is no navigation, and going back or forward between its entries is none either. It sends no
     * `hashchange`, so that is sent here, as a task, like the browser sends it after setting `location.hash`.
     *
     * @param hash the new hash, with or without "#", e.g. `#tab-objects/select/hue.0`
     */
    static setHash(hash: string): void {
        const target = `#${hash.replace(/^#/, '')}`;
        // an empty hash is "" in `location.hash`
        if ((window.location.hash || '#') === target) {
            return;
        }
        const oldURL = window.location.href;
        // compared as addresses: "#Büro" and "#B%C3%BCro" are the same
        const newURL = new URL(target, oldURL).href;
        if (newURL === oldURL) {
            return;
        }
        try {
            window.history.pushState(window.history.state, '', newURL);
        } catch (e) {
            // a sandboxed frame may not change the history
            console.warn(`Cannot change the address without a navigation: ${e as Error}`);
            window.location.hash = target;
            return;
        }
        setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL })), 0);
    }
}
