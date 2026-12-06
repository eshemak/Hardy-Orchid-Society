# Journal archive maintenance

The archive contains public, redacted copies of issues. Check each issue for personal contact details before publishing, and permanently remove them from both the PDF and extracted search text. Review redactions visually; covering text without removing underlying PDF content is not sufficient.

When adding an issue, create a reader page following the existing examples, and update `index.html`, `article-index.html` and `search-data.json`. Each search-data entry contains the issue's `title`, `date`, relative `pdf` and `viewer` filenames, and a `pages` array of extracted text in PDF page order. Include correctly transcribed article titles and authors in the appropriate page text when OCR is inaccurate. Search data is public, so review it as carefully as the PDF. Search results link to the reader with a `#page-N` fragment.

For individual article pages, use the redacted PDF as the source, proofread the text and scientific names against the original pages, and check that no personal contact details are published. Place each page under `articles/` in a topic directory; add new topics to `articles.html` as needed. Link to the article from `articles.html` and `article-index.html`, and include the author, issue date, original page link and PDF download. Leave articles not yet proofread linked to the issue.

The seven automatically extracted pages published at the user's request are marked as unproofread and link to their original issues. Proofread these against the redacted PDFs, including scientific names and illustrations, before removing their warnings.

The alphabetical article index combines titles, authors and selected subjects and species. Add verified entries in alphabetical order, using N followed by the newsletter number or JHOS followed by the journal issue number, and update the issue key with full details. Page references link to the start of the relevant article in the original reader; add a separate article link when a proofread article page exists.

The website reader uses the locally hosted PDF.js 4.10.38 distribution, including its Apache 2.0 license in `pdfjs/LICENSE`. It renders nearby pages of the redacted PDF as the reader scrolls, without sending the document to a third party.

When changing reader markup or assets incompatibly, update the version query on both reader asset URLs and the issue links in the archive and search data so visitors receive matching files rather than cached older versions.
