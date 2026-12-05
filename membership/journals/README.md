# Journal archive maintenance

The archive contains public, redacted copies of issues. Check each issue for personal contact details before publishing, and permanently remove them from both the PDF and extracted search text. Review redactions visually; covering text without removing underlying PDF content is not sufficient.

When adding an issue, create an issue viewer page following the existing examples, and update `index.html`, `article-index.html` and `search-data.json`. Set the viewer's `data-pages` to the PDF page count. Each search-data entry contains the issue's `title`, `date`, relative `pdf` and `viewer` filenames, and a `pages` array of extracted text in PDF page order. Include correctly transcribed article titles and authors in the appropriate page text when OCR is inaccurate. Search data is public, so review it as carefully as the PDF. Search results link to the viewer with a `?page=` parameter.
