import { describe, expect, it } from "vitest";
import { sniffFileType } from "../src/index.js";
import {
	ascii,
	BZIP2_HEADER,
	fileWith,
	GIF89_HEADER,
	GZIP_HEADER,
	JPEG_HEADER,
	PDF_HEADER,
	PNG_HEADER,
	RAR4_HEADER,
	RAR5_HEADER,
	SEVEN_ZIP_HEADER,
	TIFF_BE_HEADER,
	TIFF_LE_HEADER,
	WEBP_HEADER,
	XZ_HEADER,
	ZIP_HEADER,
} from "./fixtures.js";

describe("sniffFileType", () => {
	it("detects PNG", () => {
		expect(sniffFileType(fileWith(PNG_HEADER, 32))).toEqual({
			mimeType: "image/png",
			extension: "png",
		});
	});

	it("detects JPEG", () => {
		expect(sniffFileType(fileWith(JPEG_HEADER, 32))).toEqual({
			mimeType: "image/jpeg",
			extension: "jpg",
		});
	});

	it("detects GIF87a", () => {
		expect(sniffFileType(ascii("GIF87a\u0001\u0000\u0001\u0000"))).toEqual({
			mimeType: "image/gif",
			extension: "gif",
		});
	});

	it("detects GIF89a", () => {
		expect(sniffFileType(fileWith(GIF89_HEADER, 32))).toEqual({
			mimeType: "image/gif",
			extension: "gif",
		});
	});

	it("detects WebP only when both RIFF and WEBP match", () => {
		expect(sniffFileType(fileWith(WEBP_HEADER, 32))).toEqual({
			mimeType: "image/webp",
			extension: "webp",
		});
	});

	it("detects PDF", () => {
		expect(sniffFileType(fileWith(PDF_HEADER, 32))).toEqual({
			mimeType: "application/pdf",
			extension: "pdf",
		});
	});

	it("detects ZIP", () => {
		expect(sniffFileType(fileWith(ZIP_HEADER, 32))).toEqual({
			mimeType: "application/zip",
			extension: "zip",
		});
	});

	it("reports Office documents (ZIP containers) as application/zip", () => {
		// docx, xlsx and pptx are ZIP archives and share the PK header, so they are not told apart.
		expect(sniffFileType(fileWith(ZIP_HEADER, 64))?.mimeType).toBe("application/zip");
	});

	it("detects RAR5", () => {
		expect(sniffFileType(fileWith(RAR5_HEADER, 32))).toEqual({
			mimeType: "application/vnd.rar",
			extension: "rar",
		});
	});

	it("detects RAR4", () => {
		expect(sniffFileType(fileWith(RAR4_HEADER, 32))).toEqual({
			mimeType: "application/vnd.rar",
			extension: "rar",
		});
	});

	it("rejects a truncated RAR5 signature", () => {
		expect(sniffFileType(new Uint8Array(RAR5_HEADER.slice(0, 7)))).toBeUndefined();
		expect(sniffFileType(new Uint8Array(RAR5_HEADER.slice(0, 6)))).toBeUndefined();
	});

	it("detects 7z", () => {
		expect(sniffFileType(fileWith(SEVEN_ZIP_HEADER, 32))).toEqual({
			mimeType: "application/x-7z-compressed",
			extension: "7z",
		});
	});

	it("detects gzip", () => {
		expect(sniffFileType(fileWith(GZIP_HEADER, 32))).toEqual({
			mimeType: "application/gzip",
			extension: "gz",
		});
	});

	it("detects bzip2", () => {
		expect(sniffFileType(fileWith(BZIP2_HEADER, 32))).toEqual({
			mimeType: "application/x-bzip2",
			extension: "bz2",
		});
	});

	it("detects xz", () => {
		expect(sniffFileType(fileWith(XZ_HEADER, 32))).toEqual({
			mimeType: "application/x-xz",
			extension: "xz",
		});
	});

	it("detects tar from the ustar marker at offset 257", () => {
		const tar = new Uint8Array(512);
		tar.set(ascii("ustar"), 257);
		expect(sniffFileType(tar)).toEqual({ mimeType: "application/x-tar", extension: "tar" });
	});

	it("rejects a tar that is cut off before the marker", () => {
		const tar = new Uint8Array(512);
		tar.set(ascii("ustar"), 257);
		expect(sniffFileType(tar.slice(0, 260))).toBeUndefined();
	});

	it("detects TIFF in both byte orders", () => {
		const expected = { mimeType: "image/tiff", extension: "tiff" };
		expect(sniffFileType(fileWith(TIFF_LE_HEADER, 32))).toEqual(expected);
		expect(sniffFileType(fileWith(TIFF_BE_HEADER, 32))).toEqual(expected);
	});

	it("rejects RIFF files that are not WebP", () => {
		const wave = ascii("RIFF$\u0000\u0000\u0000WAVEfmt ");
		expect(sniffFileType(wave)).toBeUndefined();
	});

	it("rejects a truncated WebP that stops before the WEBP marker", () => {
		expect(sniffFileType(ascii("RIFF$\u0000\u0000\u0000"))).toBeUndefined();
	});

	it("rejects HTML, even when the name would suggest an image", () => {
		expect(sniffFileType(ascii("<!doctype html><html><script>alert(1)</script>"))).toBeUndefined();
	});

	it("rejects a truncated PNG", () => {
		expect(sniffFileType(new Uint8Array(PNG_HEADER.slice(0, 4)))).toBeUndefined();
	});

	it("rejects a PDF marker that is cut short", () => {
		expect(sniffFileType(ascii("%PDF"))).toBeUndefined();
	});

	it("rejects empty input", () => {
		expect(sniffFileType(new Uint8Array(0))).toBeUndefined();
	});
});
