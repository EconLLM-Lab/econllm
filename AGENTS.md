# Architecture rules

- Wrap the application in an eagerly imported error boundary with full-document reload recovery so rejected lazy-route downloads cannot leave a blank screen; a reload also discards cached rejected imports and stale deployment asset references.