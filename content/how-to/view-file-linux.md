---
title: "View Files in Linux: cat, less, head and tail"
description: "View files in the Linux terminal with cat, less, head and tail: line numbers, searching in less, following live logs, and reading compressed .gz logs."
h1: "How to View a File in Linux (cat, less, head, tail)"
primary: "linux cat commands"
cluster: "Search & text"
cxPrompt: "show the last 50 lines of syslog"
related: "linux-logs-journalctl, grep-search-text-linux, find-files-linux, linux-commands-cheat-sheet, edit-file-linux, count-lines-words-linux"
updated: 2026-12-23
---

Print a short file with `cat`, page through a long one with `less`, and show the end of a log with `tail`:

```bash
cat /etc/hostname
less /etc/ssh/sshd_config
sudo tail -n 50 /var/log/syslog
```

`/var/log/syslog` exists on Ubuntu 24.04. Debian 12 and 13 don't install rsyslog by default, so use `journalctl` there.

<!-- cx -->

## Which command to use

| You want | Command |
|---|---|
| Print a whole short file | `cat file` |
| Scroll and search a long file | `less file` |
| The first 20 lines | `head -n 20 file` |
| The last 50 lines | `tail -n 50 file` |
| Everything from line 100 on | `tail -n +100 file` |
| Watch a log as it grows | `tail -f file` |

## cat

| Command | Effect |
|---|---|
| `cat -n file` | Number every line |
| `cat -A file` | Show tabs as `^I`, line ends as `$` and other hidden characters |
| `cat a.txt b.txt` | Print two files one after the other |
| `tac file` | Print the file last line first |

`cat -A` is the fastest way to spot Windows line endings (`^M$`) or stray tabs in a config file.

## less

`less` opens the file one screen at a time and doesn't load it all into memory, so it handles huge logs.

| Key | Action |
|---|---|
| `Space` / `b` | Next / previous page |
| `/word` | Search forward for `word` |
| `n` / `N` | Next / previous match |
| `g` / `G` | Jump to start / end |
| `F` | Follow new lines like `tail -f` (`Ctrl+C` to stop) |
| `q` | Quit |

```bash
less -N /etc/nginx/nginx.conf
less +F /var/log/nginx/access.log
```

`-N` shows line numbers. `+F` opens straight in follow mode.

## head and tail

```bash
head -n 20 /etc/passwd
tail -n 100 /var/log/dpkg.log
sudo tail -f /var/log/nginx/error.log
sudo tail -F /var/log/nginx/access.log
```

`tail -f` follows the open file. `tail -F` follows the file name and reopens it, so it keeps working after log rotation replaces the file. Press `Ctrl+C` to stop.

To show a range of lines, here lines 50 to 60, use `sed`:

```bash
sed -n '50,60p' file
```

It prints only lines that exist in that range, so a 55-line file gives lines 50 to 55.

## Compressed and rotated logs

Older logs are rotated and gzipped, for example `/var/log/syslog.2.gz` on Ubuntu or `/var/log/dpkg.log.2.gz` on both systems. Read them without unpacking:

| Command | Effect |
|---|---|
| `zcat file.gz` | Print the decompressed contents |
| `zless file.gz` | Page through it like `less` |
| `zgrep "error" file.gz` | Search inside it like `grep` |

```bash
zgrep -i "upgrade" /var/log/dpkg.log.2.gz
```

## The systemd journal

Services on Ubuntu and Debian log to the journal, which you read with `journalctl` rather than a text file:

```bash
sudo journalctl -n 50
sudo journalctl -f
```

See [journalctl](/how-to/linux-logs-journalctl) for filtering by service and time.

## Common errors

**"Permission denied".** Many logs are readable only by root or the `adm` group. Add `sudo`.

**"No such file or directory" for /var/log/syslog.** On Debian 12 and 13 the system log lives only in the journal. Use `sudo journalctl -n 50`, or install `rsyslog` if you need the text file.

**"may be a binary file. See it anyway?"** less detected a non-text file. Press `n`. If `cat` on a binary scrambled your terminal, type `reset` and press Enter.

## Frequently asked questions

### What is the difference between cat and less?

`cat` prints the whole file at once, which suits short files and pipes. `less` shows one screen at a time and lets you scroll and search.

### How do I view a file with line numbers?

`cat -n file` prints them, and `less -N file` shows them while paging.

### How do I watch a log file in real time?

`sudo tail -F /var/log/nginx/access.log` prints new lines as they arrive and survives log rotation. Press `Ctrl+C` to stop.
