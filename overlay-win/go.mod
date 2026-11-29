module couriersunited/overlay

go 1.24

require (
	github.com/jchv/go-webview2 v0.0.0
	github.com/jchv/go-winloader v0.0.0
	golang.org/x/sys v0.0.0
)

replace (
	github.com/jchv/go-webview2 => ../../vendor-go/go-webview2
	github.com/jchv/go-winloader => ../../vendor-go/go-winloader
	golang.org/x/sys => ../../vendor-go/sys
)
