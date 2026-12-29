declare module "react-quill" {
    import * as React from "react";

    interface ReactQuillProps extends React.ComponentProps<"div"> {
        value?: string;
        onChange?: (content: string, delta?: any, source?: any, editor?: any) => void;
        modules?: any;
        formats?: any;
        theme?: string;
    }

    const ReactQuill: React.ComponentType<ReactQuillProps>;
    export default ReactQuill;
}
