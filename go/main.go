package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"
)

// MediaItem stores information about an uploaded media file.
type MediaItem struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Type     string `json:"type"`
	URL      string `json:"url"`
	FilePath string `json:"filePath"`
}

// TimelineClip represents a clip placed on the video editing timeline.
type TimelineClip struct {
	ID               string  `json:"id"`
	MediaID          string  `json:"mediaId"`
	StartTime        float64 `json:"startTime"`
	EndTime          float64 `json:"endTime"`
	TimelinePosition float64 `json:"timelinePosition"` 
	Volume           float64 `json:"volume"`
	Speed            float64 `json:"speed"`
	Name             string  `json:"name"`
	Type             string  `json:"type"`
}

// ExportRequest defines the structure for a video export request.
type ExportRequest struct {
	Clips      []TimelineClip `json:"clips"`
	Resolution string         `json:"resolution"`
	FrameRate  int            `json:"frameRate"`
}

// In-memory store for media items.
var mediaFiles = make(map[string]MediaItem)

// enableCORS sets the necessary headers for Cross-Origin Resource Sharing.
func enableCORS(w *http.ResponseWriter) {
	(*w).Header().Set("Access-Control-Allow-Origin", "*")
	(*w).Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS, PUT, DELETE")
	(*w).Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
}

func main() {
	// Create directories for media and exports if they don't exist.
	os.Mkdir("media", 0755)
	os.Mkdir("exports", 0755)

	// API endpoints
	http.HandleFunc("/api/upload", uploadHandler)
	http.HandleFunc("/api/export", exportHandler)
	// Serves media files (e.g., /api/media/my-video.mp4)
	http.HandleFunc("/api/media/", mediaHandler)

	// Serve the frontend static files from the 'dist' directory.
	fs := http.FileServer(http.Dir("./dist"))
	http.Handle("/", fs)

	fmt.Println("Server is running on http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}

// uploadHandler handles multipart file uploads.
func uploadHandler(w http.ResponseWriter, r *http.Request) {
	enableCORS(&w)
	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}
	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// 1GB max memory
	if err := r.ParseMultipartForm(1 << 30); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	files := r.MultipartForm.File["files"]
	var uploadedMedia []MediaItem

	for i, fileHeader := range files {
		file, err := fileHeader.Open()
		if err != nil {
			http.Error(w, "Failed to open file", http.StatusInternalServerError)
			return
		}
		defer file.Close()

		// Create a unique file path
		filePath := filepath.Join("media", fmt.Sprintf("%d_%s", time.Now().UnixNano(), fileHeader.Filename))
		out, err := os.Create(filePath)
		if err != nil {
			http.Error(w, "Failed to create file on server", http.StatusInternalServerError)
			return
		}
		defer out.Close()

		if _, err := io.Copy(out, file); err != nil {
			http.Error(w, "Failed to save file", http.StatusInternalServerError)
			return
		}

		// Determine file type from Content-Type header
		fileType := "unknown"
		contentType := fileHeader.Header.Get("Content-Type")
		if strings.HasPrefix(contentType, "image/") {
			fileType = "image"
		} else if strings.HasPrefix(contentType, "video/") {
			fileType = "video"
		} else if strings.HasPrefix(contentType, "audio/") {
			fileType = "audio"
		}

		// Create a unique ID for the media item
		mediaID := fmt.Sprintf("media-%d-%d", time.Now().Unix(), i)
		mediaItem := MediaItem{
			ID:       mediaID,
			Name:     fileHeader.Filename,
			Type:     fileType,
			URL:      "/api/media/" + filepath.Base(filePath),
			FilePath: filePath,
		}

		mediaFiles[mediaID] = mediaItem
		uploadedMedia = append(uploadedMedia, mediaItem)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(uploadedMedia)
}

// mediaHandler serves individual media files.
func mediaHandler(w http.ResponseWriter, r *http.Request) {
	enableCORS(&w)
	filePath := filepath.Join("media", strings.TrimPrefix(r.URL.Path, "/api/media/"))
	http.ServeFile(w, r, filePath)
}

// exportHandler handles the video export process using FFmpeg.
func exportHandler(w http.ResponseWriter, r *http.Request) {
	enableCORS(&w)
	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}
	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var req ExportRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request body: "+err.Error(), http.StatusBadRequest)
		return
	}

	outputFilename := fmt.Sprintf("export_%d.mp4", time.Now().UnixNano())
	outputPath := filepath.Join("exports", outputFilename)

	args := buildFFmpegArgs(req, outputPath)
	log.Println("Executing FFmpeg with args:", strings.Join(args, " "))

	cmd := exec.Command(".\\ffmpeg.exe", args...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		// Provide detailed error log for debugging
		log.Printf("FFmpeg failed to execute. Error: %s\nFFmpeg Output: %s", err, string(out))
		http.Error(w, "Export failed. Check server logs for details. FFmpeg output: "+string(out), http.StatusInternalServerError)
		return
	}

	log.Println("FFmpeg export successful:", outputPath)

	// Set headers to prompt file download
	w.Header().Set("Content-Disposition", "attachment; filename="+outputFilename)
	w.Header().Set("Content-Type", "video/mp4")
	http.ServeFile(w, r, outputPath)

	// Clean up the file after serving it. This is a better approach.
	go func() {
		time.Sleep(1 * time.Minute) // Give it a minute before deleting
		os.Remove(outputPath)
		log.Println("Cleaned up exported file:", outputPath)
	}()
}

// buildFFmpegArgs constructs the command-line arguments for FFmpeg based on the export request.
func buildFFmpegArgs(req ExportRequest, outputPath string) []string {
	var inputs []string
	var filterComplexParts []string
	var audioStreams []string
	var lastOverlayTag = "base" // Start with the base canvas
	var totalDuration float64

	// Sort clips by their timeline position to ensure correct layering
	sort.Slice(req.Clips, func(i, j int) bool {
		return req.Clips[i].TimelinePosition < req.Clips[j].TimelinePosition
	})

	resolution := "1920x1080"
	switch req.Resolution {
	case "720p":
		resolution = "1280x720"
	case "1080p":
		resolution = "1920x1080"
	case "4K":
		resolution = "3840x2160"
	}

	// Calculate total duration for the base canvas and audio mixing
	for _, clip := range req.Clips {
		clipDuration := (clip.EndTime - clip.StartTime) / clip.Speed
		if endtime := clip.TimelinePosition + clipDuration; endtime > totalDuration {
			totalDuration = endtime
		}
	}

	// 1. Setup base canvas and initial inputs
	filterComplexParts = append(filterComplexParts, fmt.Sprintf("color=c=black:s=%s:d=%.3f[base]", resolution, totalDuration))

	videoClips := 0
	for i, clip := range req.Clips {
		media, exists := mediaFiles[clip.MediaID]
		if !exists {
			continue // Skip if media ID is invalid
		}

		inputs = append(inputs, "-i", media.FilePath)
		clipDuration := clip.EndTime - clip.StartTime
		inputIndex := i

		// 2. Prepare Video Streams
		if clip.Type == "video" || clip.Type == "image" {
			videoStreamTag := fmt.Sprintf("v%d_processed", inputIndex)
			var trimOrLoop string
			if clip.Type == "image" {
				// For images, loop them for the required duration
				trimOrLoop = fmt.Sprintf("loop=loop=-1:size=1,trim=duration=%.3f", clipDuration)
			} else {
				// For videos, trim them
				trimOrLoop = fmt.Sprintf("trim=start=%.3f:end=%.3f", clip.StartTime, clip.EndTime)
			}

			// Chain filters: trim -> setpts (speed) -> scale -> setpts (timeline placement)
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%d:v]%s,setpts=PTS-STARTPTS,setpts=PTS/%.2f,scale=%s,setpts=PTS+%.3f/TB[%s]",
					inputIndex,
					trimOrLoop,
					clip.Speed,
					strings.Replace(resolution, "x", ":", 1),
					clip.TimelinePosition,
					videoStreamTag,
				),
			)

			// 3. Chain Overlays
			nextOverlayTag := fmt.Sprintf("ov%d", videoClips)
			if videoClips == len(req.Clips)-1 {
				nextOverlayTag = "outv" // Final video output
			}
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%s][%s]overlay=x=0:y=0:shortest=1[%s]", lastOverlayTag, videoStreamTag, nextOverlayTag),
			)
			lastOverlayTag = nextOverlayTag
			videoClips++
		}

		// 4. Prepare Audio Streams
		if clip.Type == "video" || clip.Type == "audio" {
			audioStreamTag := fmt.Sprintf("a%d_processed", inputIndex)
			audioStreams = append(audioStreams, fmt.Sprintf("[%s]", audioStreamTag))
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%d:a]atrim=start=%.3f:end=%.3f,asetpts=PTS-STARTPTS,atempo=%.2f,volume=%.2f,adelay=%.0f:all=1[%s]",
					inputIndex,
					clip.StartTime,
					clip.EndTime,
					clip.Speed,
					clip.Volume,
					clip.TimelinePosition*1000, // adelay is in milliseconds
					audioStreamTag,
				),
			)
		}
	}

	// 5. Mix Audio Streams or create silent track
	if len(audioStreams) > 0 {
		filterComplexParts = append(filterComplexParts,
			fmt.Sprintf("%s amix=inputs=%d:duration=longest[outa]", strings.Join(audioStreams, ""), len(audioStreams)),
		)
	} else {
		// If no audio, create a silent track for compatibility
		filterComplexParts = append(filterComplexParts, "anullsrc=r=48000:cl=stereo,atrim=duration=%.3f[outa]")
	}

	// Final argument assembly
	args := []string{"-y"} // Overwrite output file if it exists
	args = append(args, inputs...)
	args = append(args,
		"-filter_complex", strings.Join(filterComplexParts, "; "),
		"-map", "[outv]",
		"-map", "[outa]",
		"-c:v", "libx264",
		"-preset", "fast",
		"-crf", "23",
		"-r", strconv.Itoa(req.FrameRate),
		"-c:a", "aac",
		"-b:a", "192k",
		"-shortest", // Finish encoding when the shortest stream ends
		outputPath,
	)

	return args
}