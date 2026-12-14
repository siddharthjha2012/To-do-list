# Put the exported Teachable Machine files here

This folder contains the real Teachable Machine model used by WasteWise. Do not add placeholder files: the app should make predictions only from a model you trained.

After exporting your Teachable Machine Image Project as **TensorFlow.js**, place all of these files directly in this folder:

```text
model/
├── model.json
├── metadata.json
├── weights.bin
└── any-other-weight-file.bin
```

The weight file name varies; keep every `.bin` file exactly as it was exported. Do not place the export inside another nested folder.

If you retrain your model, replace the JSON files and every exported BIN weight file as one set. Then run the website through a local server and refresh the page. Its status should change to **Local model ready for analysis**.
