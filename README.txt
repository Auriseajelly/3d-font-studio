3D FONT STUDIO — DARK / PINK EDITION
====================================

HOW TO RUN
1. Extract this folder.
2. Open the folder in Visual Studio Code.
3. Install the VS Code extension “Live Server”.
4. Right-click index.html and choose “Open with Live Server”.
5. Internet is required for Three.js modules loaded from jsDelivr.

IMPORT YOUR EXISTING FONT FOLDER
--------------------------------
Use “Import your font folder” and select the folder that contains your OBJ files.
The browser will import every .obj in that folder in one go; you do not need to rename
or individually select the files. You can also use “Choose OBJ files instead”.

Supported letter and number names:
  Afont.obj through Zfont.obj -> A through Z
  afont.obj through zfont.obj -> a through z
  0font.obj through 9font.obj -> 0 through 9

Supported symbol names (exactly as in your folder screenshot):
  greaterthanfont.obj       -> >
  lessthanfont.obj          -> <
  slashfont.obj             -> /
  equalsfont.obj            -> =
  hyphenfont.obj            -> -
  plusfont.obj              -> +
  rightparenthesisfont.obj  -> )
  leftparenthesisfont.obj   -> (
  asteriskfont.obj          -> *
  ampersandfont.obj         -> &
  caretfont.obj             -> ^
  percentfont.obj           -> %
  dollarfont.obj            -> $
  hashfont.obj              -> #
  atfont.obj                -> @
  questionfont.obj          -> ?
  exclamationfont.obj       -> !

SVG VECTOR EXPORT
-----------------
SVG export is included. It creates a 2D vector projection of the 3D text from the
current camera angle. It is scalable and can be opened in Illustrator or Inkscape,
but it is not an editable 3D mesh and does not preserve the full rendered lighting
and material effects. PNG is the best choice for a pixel-perfect 3D render.

NOTES
-----
- All models are normalized to a similar size when imported.
- Missing characters are skipped; spaces and line breaks are retained.
- Uploaded models stay in browser memory for the current session only.
- Standard OBJ geometry is supported; separate MTL materials and textures are not.
