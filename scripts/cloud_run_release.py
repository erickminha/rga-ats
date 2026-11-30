"""Stage in Cloud Build. Promote a tested revision in a separate operator session."""
import json
import re
import subprocess
import sys
import os
import tempfile
import uuid
from contextlib import contextmanager

PROJECT = "rga-ats-homolog"
REGION = "--region=us-west1"
SERVICE = "rga-ats"
APP = "placeholder-1"
IMAGE = "us-west1-docker.pkg.dev/rga-ats-homolog/cloud-run-source-deploy/rga-ats/rga-ats"


def cli(*args):
    return subprocess.check_output(["gcloud", *args, "--project=" + PROJECT, "--quiet"],
                                   text=True).strip()


def lock_uri():
    # All releases for this service must use the same existing bucket.
    uri = os.environ.get("RGA_RELEASE_LOCK", "")
    if not re.fullmatch(r"gs://[a-z0-9._-]+/rga-ats-homolog/release.lock", uri):
        raise ValueError("Configure the shared release lock in an existing bucket")
    return uri


@contextmanager
def exclusive_release():
    uri = lock_uri()
    owner = str(uuid.uuid4())
    with tempfile.NamedTemporaryFile(mode="w") as payload:
        payload.write(owner)
        payload.flush()
        cli("storage", "cp", "--if-generation-match=0", payload.name, uri)
    # An interrupted owner leaves a lock for explicit operator recovery.
    generation = cli("storage", "objects", "describe", uri, "--format=value(generation)")
    if not generation.isdigit() or cli("storage", "cat", uri) != owner:
        raise RuntimeError("Could not confirm lock ownership")
    try:
        yield
    finally:
        cli("storage", "rm", "--if-generation-match=" + generation, uri)


def resource(kind, name):
    return json.loads(cli("run", kind, "describe", name, REGION, "--format=json"))


def serving():
    rows = [t for t in resource("services", SERVICE)["status"]["traffic"] if t.get("percent")]
    if len(rows) != 1 or rows[0]["percent"] != 100:
        raise ValueError("Split or missing traffic")
    return rows[0]["revisionName"]


def revision_image(revision):
    data = resource("revisions", revision)
    status = data["status"]
    if data["metadata"]["labels"]["serving.knative.dev/service"] != SERVICE or not any(
        c["type"] == "Ready" and c["status"] == "True" for c in status["conditions"]
    ):
        raise ValueError("Unexpected or unhealthy revision")
    app = next(c for c in data["spec"]["containers"] if c["name"] == APP)
    ref = app["image"]
    if not ref.startswith((IMAGE + ":", IMAGE + "@")):
        raise ValueError("Unexpected application repository")
    values = [ref] + [c.get("imageDigest", "") for c in status.get("containerStatuses", [])
                      if c.get("name") == APP]
    # A service-wide digest alone is ambiguous for a multi-container revision.
    if len(data["spec"]["containers"]) == 1 or status.get("imageDigest", "").startswith(IMAGE + "@"):
        values.append(status.get("imageDigest", ""))
    digests = {v.removeprefix(IMAGE + "@") for v in values
               if re.fullmatch("(?:" + re.escape(IMAGE) + "@)?sha256:[a-f0-9]{64}", v)}
    if len(digests) != 1:
        raise ValueError("Missing or inconsistent application digest")
    return IMAGE + "@" + digests.pop()


def protect(ref, tag):
    cli("artifacts", "docker", "tags", "add", ref, IMAGE + ":" + tag)
    if digest(IMAGE + ":" + tag) != ref:
        raise ValueError("Tag verification failed")


def digest(ref):
    data = json.loads(cli("artifacts", "docker", "images", "describe", ref, "--format=json"))
    value = data["image_summary"]["digest"]
    if not re.fullmatch(r"sha256:[0-9a-f]{64}", value):
        raise ValueError("Invalid registry digest")
    return IMAGE + "@" + value


def stage(image, sha, build):
    if image != IMAGE or not re.fullmatch("[a-f0-9]{40}", sha) or not re.fullmatch(
        "[0-9a-f]{8}-[0-9a-f-]{27}", build
    ):
        raise ValueError("Invalid release parameters")
    old = serving()
    previous = revision_image(old)
    target = digest(IMAGE + ":" + sha)
    suffix = "s-" + build
    new = SERVICE + "-" + suffix
    protect(previous, "ativo")
    cli("run", "services", "update", SERVICE, REGION, "--no-traffic", "--tag=" + suffix,
        "--revision-suffix=" + suffix, "--container=" + APP, "--image=" + target)
    if serving() != old or revision_image(new) != target:
        raise ValueError("Staging verification failed")
    print("After smoke and approval: python3 scripts/cloud_run_release.py promote",
          old, new, target)


def promote(old, new, expected):
    previous, target = revision_image(old), revision_image(new)
    if target != expected or digest(target) != target or digest(previous) != previous:
        raise ValueError("Recovery or staged image unavailable")
    current = serving()
    if current not in (old, new):
        raise ValueError("Traffic changed since staging")
    if current != new:
        protect(previous, "ativo")
        if serving() != old:
            raise ValueError("Concurrent release")
        cli("run", "services", "update-traffic", SERVICE, REGION, "--to-revisions=" + new + "=100")
    if serving() != new or revision_image(new) != target:
        raise ValueError("Traffic promotion unconfirmed")
    if previous != target:
        protect(previous, "rollback")
    protect(target, "ativo")


if __name__ == "__main__":
    if sys.argv[1:] == ["preflight"]:
        lock_uri()
    else:
        with exclusive_release():
            {"stage": stage, "promote": promote}[sys.argv[1]](*sys.argv[2:])
