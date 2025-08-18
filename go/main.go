package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"math"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"
)

type MediaItem struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Type     string `json:"type"`
	URL      string `json:"url"`
	FilePath string `json:"filePath"`
}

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
	URL              string  `json:"url"`
}

type ExportRequest struct {
	Clips      []TimelineClip `json:"clips"`
	Resolution string         `json:"resolution"`
	FrameRate  int            `json:"frameRate"`
}

var mediaFiles = make(map[string]MediaItem)

func enableCORS(w *http.ResponseWriter) {
	(*w).Header().Set("Access-Control-Allow-Origin", "*")
	(*w).Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS, PUT, DELETE")
	(*w).Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
}

func schemeFromReq(r *http.Request) string {
	if r.TLS != nil {
		return "https"
	}
	if proto := r.Header.Get("X-Forwarded-Proto"); proto != "" {
		return proto
	}
	return "http"
}

func main() {
	_ = os.Mkdir("media", 0755)
	_ = os.Mkdir("exports", 0755)

	http.HandleFunc("/api/upload", uploadHandler)
	http.HandleFunc("/api/export", exportHandler)
	http.HandleFunc("/api/clipinfo", clipInfoHandler)
	http.HandleFunc("/api/media/", mediaHandler)

	fs := http.FileServer(http.Dir("./dist"))
	http.Handle("/", fs)

	fmt.Println("Server is running on http://localhost:8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}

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

	if err := r.ParseMultipartForm(1 << 30); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	files := r.MultipartForm.File["files"]
	var uploadedMedia []MediaItem
	base := fmt.Sprintf("%s://%s", schemeFromReq(r), r.Host)

	for i, fileHeader := range files {
		file, err := fileHeader.Open()
		if err != nil {
			http.Error(w, "Failed to open file", http.StatusInternalServerError)
			return
		}
		defer file.Close()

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

		fileType := "unknown"
		contentType := fileHeader.Header.Get("Content-Type")
		if strings.HasPrefix(contentType, "image/") {
			fileType = "image"
		} else if strings.HasPrefix(contentType, "video/") {
			fileType = "video"
		} else if strings.HasPrefix(contentType, "audio/") {
			fileType = "audio"
		}

		mediaID := fmt.Sprintf("media-%d-%d", time.Now().Unix(), i)
		publicURL := base + "/api/media/" + filepath.Base(filePath)

		mediaItem := MediaItem{
			ID:       mediaID,
			Name:     fileHeader.Filename,
			Type:     fileType,
			URL:      publicURL,
			FilePath: filePath,
		}

		mediaFiles[mediaID] = mediaItem
		uploadedMedia = append(uploadedMedia, mediaItem)
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(uploadedMedia)
}

func mediaHandler(w http.ResponseWriter, r *http.Request) {
	enableCORS(&w)
	filePath := filepath.Join("media", strings.TrimPrefix(r.URL.Path, "/api/media/"))
	http.ServeFile(w, r, filePath)
}

func clipInfoHandler(w http.ResponseWriter, r *http.Request) {
	enableCORS(&w)
	if r.Method == "OPTIONS" {
		w.WriteHeader(http.StatusOK)
		return
	}
	if r.Method != "POST" {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var clip TimelineClip
	if err := json.NewDecoder(r.Body).Decode(&clip); err != nil {
		http.Error(w, "Invalid request body: "+err.Error(), http.StatusBadRequest)
		return
	}

	media, exists := mediaFiles[clip.MediaID]
	if !exists {
		http.Error(w, "Media not found", http.StatusNotFound)
		return
	}

	clipInfo := struct {
		ID        string  `json:"id"`
		Name      string  `json:"name"`
		Type      string  `json:"type"`
		URL       string  `json:"url"`
		Duration  float64 `json:"duration"`
		StartTime float64 `json:"startTime"`
		EndTime   float64 `json:"endTime"`
	}{
		ID:        clip.ID,
		Name:      media.Name,
		Type:      media.Type,
		URL:       media.URL,
		StartTime: clip.StartTime,
		EndTime:   clip.EndTime,
		Duration:  clip.EndTime - clip.StartTime,
	}

	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(clipInfo)
}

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

	// ตรวจสอบประเภทสื่อ
	hasVideo := false
	hasAudio := false
	for _, clip := range req.Clips {
		if clip.Type == "video" || clip.Type == "image" {
			hasVideo = true
		}
		if clip.Type == "audio" || clip.Type == "video" {
			hasAudio = true
		}
	}

	// กำหนดนามสกุลไฟล์และ Content-Type
	outputExt := "mp4"
	if hasVideo {
		outputExt = "mp4"
	} else if hasAudio {
		outputExt = "mp3"
	}

	outputFilename := fmt.Sprintf("export_%d.%s", time.Now().UnixNano(), outputExt)
	outputPath := filepath.Join("exports", outputFilename)

	args := buildFFmpegArgs(req, outputPath, hasVideo, hasAudio)
	log.Println("Executing FFmpeg with args:", strings.Join(args, " "))

	cmd := exec.Command("./ffmpeg", args...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		log.Printf("FFmpeg failed. Error: %s\nFFmpeg Output: %s", err, string(out))
		http.Error(w, "Export failed. FFmpeg output: "+string(out), http.StatusInternalServerError)
		return
	}

	log.Println("FFmpeg export successful:", outputPath)

	w.Header().Set("Content-Disposition", "attachment; filename="+outputFilename)
	if outputExt == "mp3" {
		w.Header().Set("Content-Type", "audio/mpeg")
	} else {
		w.Header().Set("Content-Type", "video/mp4")
	}
	http.ServeFile(w, r, outputPath)

	go func() {
		time.Sleep(1 * time.Minute)
		_ = os.Remove(outputPath)
		log.Println("Cleaned up exported file:", outputPath)
	}()
}

func buildFFmpegArgs(req ExportRequest, outputPath string, hasVideo bool, hasAudio bool) []string {
	var inputs []string
	var filterComplexParts []string

	sort.Slice(req.Clips, func(i, j int) bool {
		return req.Clips[i].TimelinePosition < req.Clips[j].TimelinePosition
	})

	// กรณีเฉพาะเสียง
	if !hasVideo && hasAudio {
		var audioStreams []string
		audioIndex := 0
		// เปลี่ยน idx เป็น _ เนื่องจากไม่ได้ใช้
		for _, clip := range req.Clips {
			if clip.Type != "audio" && clip.Type != "video" {
				continue
			}
			media := mediaFiles[clip.MediaID]
			inputs = append(inputs, "-i", media.FilePath)

			speed := math.Max(clip.Speed, 1)
			dur := (clip.EndTime - clip.StartTime) / speed

			// ตั้งค่าเริ่มต้นหากไม่ระบุ
			if clip.EndTime == 0 {
				clip.EndTime = dur
			}

			audioTag := fmt.Sprintf("a%d", audioIndex)
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%d:a]atrim=start=%.3f:end=%.3f,asetpts=PTS-STARTPTS,atempo=%.3f,volume=%.3f,adelay=%.0f|%.0f[%s]",
					audioIndex, clip.StartTime, clip.EndTime,
					speed, clip.Volume, clip.TimelinePosition*1000, clip.TimelinePosition*1000, audioTag))
			audioStreams = append(audioStreams, fmt.Sprintf("[%s]", audioTag))
			audioIndex++
		}

		if len(audioStreams) == 0 {
			filterComplexParts = append(filterComplexParts, "anullsrc=r=48000:cl=stereo,duration=1[outa]")
		} else {
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("%samix=inputs=%d:duration=longest:normalize=0[outa]", strings.Join(audioStreams, ""), len(audioStreams)))
		}

		args := []string{"-y"}
		args = append(args, inputs...)
		args = append(args,
			"-filter_complex", strings.Join(filterComplexParts, "; "),
			"-map", "[outa]",
			"-c:a", "libmp3lame", "-b:a", "192k",
			outputPath,
		)
		return args
	}

	// กรณีมีวิดีโอ
	resolution := "1920x1080"
	switch req.Resolution {
	case "720p":
		resolution = "1280x720"
	case "1080p":
		resolution = "1920x1080"
	case "4K":
		resolution = "3840x2160"
	}

	var audioStreams []string
	var totalDuration float64
	lastOverlay := "base"

	for _, clip := range req.Clips {
		speed := math.Max(clip.Speed, 1)
		dur := (clip.EndTime - clip.StartTime) / speed
		if clip.TimelinePosition + dur > totalDuration {
			totalDuration = clip.TimelinePosition + dur
		}
	}

	// ตั้งค่าพื้นหลัง
	if totalDuration == 0 {
		totalDuration = 5 // ค่าเริ่มต้น 5 วินาที
	}
	filterComplexParts = append(filterComplexParts,
		fmt.Sprintf("color=c=black:s=%s:d=%.3f[base]", resolution, totalDuration))

	vidCount := 0
	for idx, clip := range req.Clips {
		media := mediaFiles[clip.MediaID]
		inputs = append(inputs, "-i", media.FilePath)

		speed := math.Max(clip.Speed, 1)
		dur := (clip.EndTime - clip.StartTime) / speed

		// จัดการภาพเดี่ยว: ตั้งค่าเริ่มต้น 5 วินาที
		if clip.Type == "image" && dur == 0 {
			dur = 5
			clip.EndTime = clip.StartTime + 5
		}

		if clip.Type == "video" || clip.Type == "image" {
			vidTag := fmt.Sprintf("v%d", idx)
			var trim string
			if clip.Type == "image" {
				trim = fmt.Sprintf("loop=loop=-1:size=1:start=0,trim=duration=%.3f", dur)
			} else {
				trim = fmt.Sprintf("trim=start=%.3f:end=%.3f", clip.StartTime, clip.EndTime)
			}
			
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%d:v]%s,setpts=PTS-STARTPTS,setpts=PTS/%.6f,scale=%s,setsar=1,tpad=start_duration=%.3f[%s]",
					idx, trim, speed,
					strings.Replace(resolution, "x", ":", 1),
					clip.TimelinePosition, vidTag,
				))
			vidCount++
			outTag := fmt.Sprintf("ov%d", vidCount)
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%s][%s]overlay=eof_action=pass:x=0:y=0[%s]", lastOverlay, vidTag, outTag))
			lastOverlay = outTag
		}

		if clip.Type == "video" || clip.Type == "audio" {
			audioTag := fmt.Sprintf("a%d", idx)
			filterComplexParts = append(filterComplexParts,
				fmt.Sprintf("[%d:a]atrim=start=%.3f:end=%.3f,asetpts=PTS-STARTPTS,atempo=%.3f,volume=%.3f,adelay=%.0f|%.0f[%s]",
					idx, clip.StartTime, clip.EndTime,
					speed, clip.Volume, clip.TimelinePosition*1000, clip.TimelinePosition*1000, audioTag))
			audioStreams = append(audioStreams, fmt.Sprintf("[%s]", audioTag))
		}

		// เพิ่มบรรทัดนี้เพื่อใช้ตัวแปร idx และระงับข้อผิดพลาด
		_ = idx
	}

	filterComplexParts = append(filterComplexParts, fmt.Sprintf("[%s]format=yuv420p[outv]", lastOverlay))
	if len(audioStreams) > 0 {
		filterComplexParts = append(filterComplexParts,
			fmt.Sprintf("%samix=inputs=%d:duration=longest:normalize=0,volume=1.0[outa]", strings.Join(audioStreams, ""), len(audioStreams)))
	} else {
		filterComplexParts = append(filterComplexParts,
			fmt.Sprintf("anullsrc=r=48000:cl=stereo,atrim=duration=%.3f[outa]", totalDuration))
	}

	args := []string{"-y"}
	args = append(args, inputs...)
	args = append(args,
		"-filter_complex", strings.Join(filterComplexParts, "; "),
		"-map", "[outv]", "-map", "[outa]",
		"-c:v", "libx264", "-preset", "fast", "-crf", "23",
		"-r", strconv.Itoa(req.FrameRate),
		"-pix_fmt", "yuv420p",
		"-c:a", "aac", "-b:a", "192k",
		outputPath,
	)
	return args
}