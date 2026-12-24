---
title: "Download Files in Linux with wget and curl"
description: "Download files in Linux with wget and curl: resume, rename, fetch many files at once, verify checksums, and fix SSL, 403 and wrong-file errors."
h1: "How to Download Files in Linux with wget and curl"
primary: "linux download file command"
cluster: "Networking"
cxPrompt: "download this file and check its checksum"
related: "transfer-files-scp-rsync, install-software-linux, extract-tar-zip-linux, check-disk-space-linux"
updated: 2026-12-24
---

Download a file into the current directory with either tool:

```bash
wget https://example.com/files/app.tar.gz
```

```bash
curl -fLO https://example.com/files/app.tar.gz
```

If one is missing, install it with `sudo apt install wget curl`.

The `curl` options matter: `-O` saves under the original name, `-L` follows redirects, and `-f` fails on an error instead of saving the error page as your file.

<!-- cx -->

## wget and curl side by side

| Task | wget | curl |
|---|---|---|
| Save under another name | `wget -O app.tgz URL` | `curl -fL -o app.tgz URL` |
| Resume a broken download | `wget -c URL` | `curl -fL -C - -O URL` |
| Limit the speed | `wget --limit-rate=2m URL` | `curl -fL --limit-rate 2M -O URL` |
| Hide progress, keep errors | `wget -nv URL` | `curl -fsSL -O URL` |
| Show only the headers | `wget -S --spider URL` | `curl -IL URL` |
| Retry when the server fails | `wget --tries=5 URL` | `curl -fL --retry 5 -O URL` |

`wget` is made for downloading files, and it can follow links. `curl` also sends data, so it's the usual choice for APIs and scripts.

Put the URL in quotes whenever it contains `&`, `?` or spaces. Otherwise the shell cuts it off at the `&`.

## Verify what you downloaded

A checksum shows that the file is complete and unchanged. This example downloads the published checksums for Ubuntu 24.04:

```bash
curl -fLO https://releases.ubuntu.com/24.04/SHA256SUMS
```

With the ISO file in the same directory, compare it:

```bash
sha256sum -c SHA256SUMS --ignore-missing
```

`OK` means that the file matches. If a site shows you a single checksum, run `sha256sum app.tar.gz` and compare the result.

A checksum from the same server only protects against a damaged download. If the project also publishes a GPG signature, verify that too.

## Download many files

Put one URL per line in a text file, then run:

```bash
wget -c -i urls.txt
```

For numbered files, `curl` can build the names. Quote the URL so the shell leaves the brackets alone:

```bash
curl -fL --remote-name-all "https://example.com/data/part[01-12].csv"
```

To fetch a directory listing from a web server, stay below the starting folder with `-np` and wait between requests:

```bash
wget -r -np -nH -l 2 --wait=1 https://example.com/data/
```

Check that the site allows automated downloads first.

## Keep a long download running

Over SSH, a dropped connection stops the download. Send it to the background, with the output in a log:

```bash
wget -b -c -o download.log https://example.com/files/large.iso
tail -f download.log
```

`Ctrl+C` stops `tail`, and the download goes on. Check the free space with `df -h .` before you start a large one.

## Download from a site that needs a login

Passwords typed on the command line end up in your shell history and are visible to other users in the process list. With `curl`, give only the user name, and it asks for the password:

```bash
curl -fL -u alice -O https://example.com/private/report.pdf
```

For an API token, read it without showing it, then hand it to `curl` on standard input:

```bash
read -rs TOKEN
printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -fL --config - -O https://example.com/api/export.csv
```

## Before you run a downloaded script

Many projects offer an install command that pipes `curl` into a shell. Save the script and read it first:

```bash
curl -fsSL https://example.com/install.sh -o install.sh
less install.sh
```

If you're happy with it, run it with `bash install.sh`. When a program is available through APT, [install it from there](/how-to/install-software-linux) so that it gets updates.

## Common errors

**The file is tiny or contains HTML.** You saved a web page, such as a login or error page. Check it with `file app.tar.gz`, then use the direct link and `curl -fL`.

**"403 Forbidden".** The server refuses the request. The link may have expired, need a login, or block automated tools.

**"SSL certificate problem" or "cannot verify certificate".** Check the clock with `timedatectl`, then run `sudo apt install --reinstall ca-certificates`. Don't use `-k` or `--no-check-certificate`, because they turn off the protection against tampered downloads.

**"Could not resolve host".** DNS isn't working, or the name is misspelled. Test with `getent hosts example.com`.

**A second copy named `app.tar.gz.1`.** `wget` doesn't overwrite an existing file. Use `-c` to continue the first one, or `-O` to pick the name.

## Frequently asked questions

### Where does wget save files?

In the directory you run it from. Choose another one with `wget -P ~/Downloads URL`.

### Should I use wget or curl?

For one file, either works. Use `wget` for resuming, lists of files and whole folders. Use `curl` for APIs, uploads and scripts that need the response.

### How do I continue a download that stopped?

Run the same command in the same directory with `wget -c URL`, or with `curl -fL -C - -O URL`. The server has to support partial downloads. Verify the checksum afterwards.
