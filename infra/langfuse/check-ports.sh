#!/bin/bash
# Check that a Compose config publishes ports, and every one of them on 127.0.0.1 only.
#
# Usage: docker compose config --format json | /bin/bash infra/langfuse/check-ports.sh
# Exits 0 only when jq read one config and found at least one port, each with one port number
# on 127.0.0.1. Everything else is an error: another address, no address, a port range, a port
# without a number, an entry or a config of another shape, a jq that is missing or fails.
#
# The config holds the secrets from .env: only port numbers and addresses are ever printed, and
# jq's own errors are dropped because they can quote the config.
# up.sh runs this script, and sets the PATH in which jq is looked up.
set -euo pipefail

# Prints the number of ports when all are on 127.0.0.1, otherwise "<published> <host_ip>" for each
# one that is not: "*" when no address is set (all interfaces), "?" for a value of another shape.
PORT_CHECK='
  def only(kind): if type == kind then . else error("unexpected shape") end;
  def published:
    .published | tostring | if test("\\A[0-9]+(-[0-9]+)?\\z") then . else "?" end;
  def address:
    .host_ip | if . == null or . == "" then "*"
      elif type == "string" and test("\\A[0-9A-Fa-f.:]*[.:][0-9A-Fa-f.:]*\\z") then .
      else "?" end;
  def binding: if type == "object" then "\(published) \(address)" else "? ?" end;
  def is_local: test("\\A[0-9]+ 127\\.0\\.0\\.1\\z");

  if length == 1 then .[0].services else error("not one document") end
  | only("object")
  | [.[] | select(has("ports")) | .ports | only("array") | .[] | binding]
  | if all(is_local) then length else .[] | select(is_local | not) end
'

fail() {
  echo "ERROR: $1" >&2
  exit 1
}

command -v jq >/dev/null || fail "the port check needs jq, and there is none in $PATH"
answer=$(jq --slurp --raw-output "$PORT_CHECK" 2>/dev/null) || answer=""
case "$answer" in
  "") fail "the port check cannot read the output of docker compose config" ;;
  0) fail "docker compose config shows no published ports; expected web on 127.0.0.1:3000" ;;
  *[!0-9]*) fail "these published ports are not bound to 127.0.0.1 (published host_ip):
$answer" ;;
esac
echo "All $answer published ports are bound to 127.0.0.1"
