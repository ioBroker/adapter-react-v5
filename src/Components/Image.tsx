import React, { type JSX, Component } from 'react';

import { Box, type SxProps } from '@mui/material';

import { IconNoIcon } from '../icons/IconNoIcon';
import { getInlineSvg } from './InlineSvg';

interface ImageProps {
    /* The color */
    color?: string;
    /* The source of the image */
    src?: string;
    /* The image prefix (default: './files/') */
    imagePrefix?: string;
    /* The CSS class name */
    className?: string;
    /* Show image errors (or just show no image)? */
    showError?: boolean;
    sx?: SxProps;
}

interface ImageState {
    color?: string;
    src?: string;
    imgError?: boolean;
    showError?: boolean;
}

/**
 * A component for displaying an image.
 */
export class Image extends Component<ImageProps, ImageState> {
    static REMOTE_SERVER: boolean = window.location.hostname.includes('iobroker.in');

    static REMOTE_PREFIX: string = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);

    constructor(props: ImageProps) {
        super(props);
        this.state = {
            color: this.props.color || '',
            src: this.props.src || '',
            imgError: false,
            showError: !!this.props.showError,
        };
    }

    static getDerivedStateFromProps(props: ImageProps, state: ImageState): Partial<ImageState> | null {
        const newState: ImageState = {};
        let changed = false;

        if (props && state && props.src !== state.src) {
            newState.src = props.src;
            changed = true;
        }

        if (props && state && props.color !== state.color) {
            newState.color = props.color;
            changed = true;
        }

        if (props && state && props.showError !== state.showError) {
            newState.showError = props.showError;
            changed = true;
        }

        return changed ? newState : null;
    }

    render(): JSX.Element | null {
        const isData = !!this.state.src?.startsWith('data:');
        const picture = isData ? getInlineSvg(this.state.src!) : null;
        if (picture) {
            return (
                <Box
                    component="svg"
                    sx={this.props.sx}
                    className={this.props.className}
                    {...picture.attributes}
                    style={this.state.color ? { ...picture.style, color: this.state.color } : picture.style}
                    dangerouslySetInnerHTML={{ __html: picture.html }}
                />
            );
        }
        if (this.state.src) {
            if (this.state.imgError || !this.state.src) {
                return <IconNoIcon className={this.props.className} />;
            }
            if (
                Image.REMOTE_SERVER &&
                !isData &&
                !this.state.src.startsWith('http://') &&
                !this.state.src.startsWith('https://')
            ) {
                let src = (this.props.imagePrefix || '') + this.state.src;
                if (src.startsWith('./')) {
                    src = Image.REMOTE_PREFIX + src.substring(2);
                } else if (!src.startsWith('/')) {
                    src = Image.REMOTE_PREFIX + src;
                }
                return (
                    <Box
                        component="img"
                        sx={this.props.sx}
                        className={this.props.className}
                        src={`https://remote-files.iobroker.in${src}`}
                        alt=""
                        onError={() =>
                            this.props.showError ? this.setState({ imgError: true }) : this.setState({ src: '' })
                        }
                    />
                );
            }

            return (
                <Box
                    component="img"
                    sx={this.props.sx}
                    className={this.props.className}
                    src={isData ? this.state.src : (this.props.imagePrefix || '') + this.state.src}
                    alt=""
                    onError={() =>
                        this.props.showError ? this.setState({ imgError: true }) : this.setState({ src: '' })
                    }
                />
            );
        }

        return null;
    }
}
