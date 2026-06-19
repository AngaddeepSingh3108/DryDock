import fs from "fs";
import readline from "readline";
import { ZipArchive } from "archiver";

export function createChunkedZipStream(
  cleanedPath: string,
  chunkSize: number
): ZipArchive {
  const archive = new ZipArchive({
    zlib: { level: 9 }, // Maximum compression
  });

  // Run the processing asynchronously so we can return the archive stream immediately
  (async () => {
    try {
      if (!fs.existsSync(cleanedPath)) {
        throw new Error(`Cleaned file not found at path: ${cleanedPath}`);
      }

      const fileStream = fs.createReadStream(cleanedPath);
      const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity,
      });

      let header = "";
      let partNumber = 1;
      let currentChunkRows: string[] = [];
      let isFirstLine = true;

      for await (const line of rl) {
        if (isFirstLine) {
          header = line;
          isFirstLine = false;
          continue;
        }

        currentChunkRows.push(line);

        if (currentChunkRows.length >= chunkSize) {
          const chunkContent = [header, ...currentChunkRows].join("\n") + "\n";
          archive.append(chunkContent, { name: `cleaned_part_${partNumber}.csv` });
          partNumber++;
          currentChunkRows = [];
        }
      }

      // Append any remaining rows
      if (currentChunkRows.length > 0 || partNumber === 1) {
        const chunkContent = [header, ...currentChunkRows].join("\n") + "\n";
        archive.append(chunkContent, { name: `cleaned_part_${partNumber}.csv` });
      }

      await archive.finalize();
    } catch (err: any) {
      archive.emit("error", err);
    }
  })();

  return archive;
}
