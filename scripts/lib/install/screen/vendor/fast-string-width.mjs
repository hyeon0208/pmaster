// fast-string-width 3.0.2. Copied as published, only the import paths are changed. License: MIT, THIRD_PARTY_NOTICES.md.
/* IMPORT */
import fastStringTruncatedWidth from './fast-string-truncated-width.mjs';
/* HELPERS */
const NO_TRUNCATION = {
    limit: Infinity,
    ellipsis: '',
    ellipsisWidth: 0,
};
/* MAIN */
const fastStringWidth = (input, options = {}) => {
    return fastStringTruncatedWidth(input, NO_TRUNCATION, options).width;
};
/* EXPORT */
export default fastStringWidth;
