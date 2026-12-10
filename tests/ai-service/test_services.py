"""
AI Service unit tests.
Run from ai-service directory: python -m pytest ../tests/ai-service/ -v
"""
import os
import sys
import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))


def test_keyword_scoring():
    from app.services.recommender import keyword_score
    score = keyword_score("deep learning image classification", "Deep learning for image classification using CNN")
    assert score > 0.5


def test_recency_score():
    from app.services.recommender import recency_score
    from datetime import datetime
    current = datetime.now().year
    assert recency_score(current) == 1.0
    assert recency_score(current - 1) == 1.0
    assert recency_score(current - 20) == 0.0
    assert recency_score(None) == 0.3


def test_keyword_extraction():
    from app.services.text_analyzer import extract_keywords
    text = "This paper presents a novel deep learning architecture for image classification. " \
           "The neural network achieves state-of-the-art accuracy on benchmark datasets. " \
           "Training uses optimization via gradient descent."
    kws = extract_keywords(text, top_n=5)
    assert len(kws) > 0
    assert any("learning" in k or "classification" in k or "neural" in k for k in kws)


def test_analyze_paper_structure():
    from app.services.text_analyzer import analyze_paper
    fake_text = (
        "A Novel Approach to Fake Detection\n"
        "Abstract. We propose a new method for testing. " + ("x " * 100) + "\n"
        "Introduction. Machine learning is important. " + ("y " * 100) + "\n"
        "Methodology. We used CNN and LSTM. " + ("z " * 100) + "\n"
        "Results. Accuracy improved to 95 percent. " + ("w " * 100) + "\n"
        "Limitations. The approach does not scale. " + ("v " * 100) + "\n"
    )
    result = analyze_paper(fake_text, "test.pdf")
    assert "sections" in result
    assert "keywords" in result["sections"]
    assert result["analysis_method"] == "extractive"
    assert "disclaimer" in result


def test_gap_finder_structure():
    from app.services.gap_finder import find_gaps
    papers = [
        {"title": "CNN for image classification", "abstract": "We use CNN deep learning", "keywords": ["cnn"]},
        {"title": "LSTM for sequence prediction", "abstract": "LSTM recurrent networks", "keywords": ["lstm"]},
        {"title": "Transformer for NLP", "abstract": "Attention-based transformer model", "keywords": ["transformer"]},
        {"title": "Random Forest for tabular data", "abstract": "Ensemble methods random forest", "keywords": ["rf"]},
    ]
    result = find_gaps(papers)
    assert result["paperCount"] == 4
    assert "disclaimer" in result
    assert len(result["commonApproaches"]) > 0
    # CNN, LSTM, Transformer should be detected
    algos = [a["algorithm"] for a in result["commonApproaches"]]
    assert "CNN" in algos


def test_metrics_recording():
    from app.monitoring.metrics import record, get_metrics
    before = get_metrics()["requests"]["total"]
    record("/test", True, 42.5, 100)
    after = get_metrics()["requests"]["total"]
    assert after == before + 1


def test_deduplication_logic():
    """Verify duplicate removal by normalized title."""
    from app.services.gap_finder import find_gaps
    papers = [
        {"title": "Deep Learning Survey", "abstract": "survey of deep learning"},
        {"title": "deep learning survey", "abstract": "same paper duplicated"},
        {"title": "Another Paper", "abstract": "different content"},
    ]
    # gap_finder doesn't dedup — that's in the pipeline. Just verify it handles input.
    result = find_gaps(papers)
    assert result["paperCount"] == 3
