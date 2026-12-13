## Windows machine notes

- PowerShell is the main shell; Git Bash is also available. Run `codex` from PowerShell: its Git Bash shim fails.
- A heredoc in Git Bash can collapse backslashes. When a script patches source that holds escapes, build them with `chr(92)`, assert that each needle occurs once, then write. For a change of one or two lines, use the edit tool.
- Keep each file's line endings. Check them with `git ls-files --eol <file>`: Git Bash `grep $'\r'` is not reliable here. A CRLF shell script fails at the shebang in a Linux container.
- Never install `node_modules` in a container through a Windows bind mount. It is slow, and it puts Linux binaries where Windows needs win32 ones. Install on the host, or copy the source into the image.
- Heavy jobs (GPU, machine learning, full test gates) can overheat or exhaust this laptop. Run one at a time, with limits.
- A deep path can fail with "Filename too long". Remove it with `cmd /c rmdir /s /q <dir>`.
