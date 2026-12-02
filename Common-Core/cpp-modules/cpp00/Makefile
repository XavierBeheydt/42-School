# Test harness of the module (not graded): builds each exercise with the
# learner's own Makefile, then runs the tests.
EXERCISES := ex00 ex01

all:
	@for ex in $(EXERCISES); do $(MAKE) -C $$ex || exit 1; done

test: all
	./tests/run.sh

clean fclean re:
	@for ex in $(EXERCISES); do $(MAKE) -C $$ex $@ || exit 1; done

.PHONY: all test clean fclean re
