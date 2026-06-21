from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from analyzers.behavioral_diversity import compute_behavioral_diversity
from analyzers.fault_localization import localize_faults
from analyzers.mutation_analysis import analyze_mutations

app = FastAPI(title="DeepGauge ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class BehavioralRequest(BaseModel):
    outputs: list[Any]


class FaultRequest(BaseModel):
    code: str
    errors: list[str]


class MutationRequest(BaseModel):
    original_results: list[dict]
    mutant_results: list[dict]


@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-service"}


@app.post("/analyze/behavioral")
def analyze_behavioral(req: BehavioralRequest):
    return compute_behavioral_diversity(req.outputs)


@app.post("/analyze/fault-lines")
def analyze_fault_lines(req: FaultRequest):
    lines = localize_faults(req.code, req.errors)
    return {"lines": lines}


@app.post("/analyze/mutations")
def analyze_mutation_results(req: MutationRequest):
    return analyze_mutations(req.original_results, req.mutant_results)
